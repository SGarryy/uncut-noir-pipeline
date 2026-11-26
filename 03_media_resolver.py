"""Stage 3 (V3): Watermark-free media resolver (Pexels >=1920p, Wikimedia >=1200px, FLUX/Pollinations) + cache prune."""

import base64
import hashlib
import re
import subprocess
import time
from io import BytesIO
from pathlib import Path
from urllib.parse import quote

import requests
from PIL import Image

from cleanup_cache import prune_orphaned_cache
from config import (
    BASE_DIR,
    FPS,
    GEMINI_API_KEY,
    HEIGHT,
    LATEST_STORYBOARD_PATH,
    MEDIA_CACHE_DIR,
    NVIDIA_API_KEY,
    PEXELS_API_KEY,
    WIDTH,
)
from schema import Shot, Storyboard

STYLE_SUFFIX_DIORAMA = (
    ", stylized 3D minimalist faceless figures, matte clay PBR shaders, "
    "Fern and Cold Ledger 3D documentary aesthetic, moody volumetric rim lighting, "
    "detailed 3D environment filling entire 16:9 frame, Blender Cycles render, "
    "no text, no watermarks"
)

NVIDIA_FLUX_ENDPOINTS = (
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell",
        {"width": 1344, "height": 768, "steps": 4},
    ),
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev",
        {"width": 1344, "height": 768, "steps": 20, "cfg_scale": 3.5},
    ),
)

WIKIMEDIA_HEADERS = {
    "User-Agent": "UncutSocietyPipeline/3.0 (https://github.com/SGarryy/uncut-noir-pipeline)"
}

_NVIDIA_TIMED_OUT = False
_LAST_POLLINATIONS_TS = 0.0


def _digest(payload: str) -> str:
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _save_cropped_1080p_png(
    image_bytes: bytes, output_path: Path, apply_crop: bool = True
) -> None:
    """Save image bytes as full-bleed 1920x1080 PNG, optionally stripping 6% edge watermarks."""
    with Image.open(BytesIO(image_bytes)) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        if apply_crop and w >= 100 and h >= 100:
            rgb = rgb.crop((int(0.03 * w), int(0.03 * h), int(0.97 * w), int(0.97 * h)))
        if rgb.size != (WIDTH, HEIGHT):
            rgb = rgb.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        rgb.save(output_path, format="PNG")


def _probe_video_valid(video_path: Path) -> bool:
    if not video_path.exists() or video_path.stat().st_size < 10_000:
        return False
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(video_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        return False
    lines = [ln.strip() for ln in res.stdout.splitlines() if ln.strip()]
    if len(lines) < 3:
        return False
    try:
        return float(lines[-1]) >= 0.5
    except ValueError:
        return False


def _normalize_video_1080p(raw_video: Path, output_path: Path) -> bool:
    """Normalize Pexels video to full-bleed 1920x1080 30fps H.264 MP4 (muted, <=7s)."""
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(raw_video),
        "-t",
        "7",
        "-vf",
        f"scale={WIDTH}:{HEIGHT}:force_original_aspect_ratio=increase,crop={WIDTH}:{HEIGHT},fps={FPS},setsar=1",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "-an",
        str(output_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    return res.returncode == 0 and _probe_video_valid(output_path)


def _fetch_pexels_video(query: str, dest_mp4: Path) -> bool:
    if not PEXELS_API_KEY or not query.strip():
        return False
    print(f"[03_media_resolver] Pexels 1080p video search: {query.strip()!r}")
    try:
        resp = requests.get(
            "https://api.pexels.com/videos/search",
            headers={"Authorization": PEXELS_API_KEY},
            params={"query": query.strip(), "orientation": "landscape", "per_page": 8},
            timeout=15,
        )
        if resp.status_code != 200:
            return False
        for vid in resp.json().get("videos", []):
            files = sorted(
                vid.get("video_files", []),
                key=lambda f: f.get("width") or 0,
                reverse=True,
            )
            for vf in files:
                w = vf.get("width") or 0
                h = vf.get("height") or 0
                if vf.get("file_type") == "video/mp4" and w >= 1920 and w > h:
                    dl = requests.get(vf["link"], timeout=30)
                    if dl.status_code == 200 and dl.content:
                        tmp_raw = dest_mp4.with_name(f"{dest_mp4.stem}_pexels.mp4")
                        tmp_raw.write_bytes(dl.content)
                        ok = _normalize_video_1080p(tmp_raw, dest_mp4)
                        tmp_raw.unlink(missing_ok=True)
                        if ok:
                            return True
    except Exception as exc:
        print(f"[03_media_resolver] Pexels video failed: {exc}")
    return False


def _fetch_wikimedia_highres_photo(queries: list[str], dest_png: Path) -> bool:
    """Fetch Wikimedia Commons photo ONLY if imageinfo width >= 1200px."""
    for query in queries:
        q = query.strip()
        if not q:
            continue
        print(f"[03_media_resolver] Wikimedia Commons (>=1200px) search: {q!r}")
        try:
            resp = requests.get(
                "https://commons.wikimedia.org/w/api.php",
                headers=WIKIMEDIA_HEADERS,
                params={
                    "action": "query",
                    "generator": "search",
                    "gsrsearch": q,
                    "gsrnamespace": 6,
                    "gsrlimit": 10,
                    "prop": "imageinfo",
                    "iiprop": "url|mime|size",
                    "format": "json",
                },
                timeout=15,
            )
            if resp.status_code != 200:
                continue
            pages = (resp.json().get("query") or {}).get("pages", {})
            for page in pages.values():
                info_list = page.get("imageinfo") or []
                if not info_list:
                    continue
                info = info_list[0]
                mime = (info.get("mime") or "").lower()
                url = info.get("url") or ""
                width = int(info.get("width") or 0)
                height = int(info.get("height") or 0)
                if mime not in ("image/jpeg", "image/png") or not url:
                    continue
                if width < 1200 or height < 600:
                    continue
                img_resp = requests.get(url, headers=WIKIMEDIA_HEADERS, timeout=25)
                if img_resp.status_code != 200 or len(img_resp.content) < 20_000:
                    continue
                try:
                    with Image.open(BytesIO(img_resp.content)) as im:
                        if im.width < 1200:
                            continue
                        rgb = im.convert("RGB")
                        # Full-bleed 16:9 center crop/scale to 1920x1080
                        target_ratio = WIDTH / HEIGHT
                        cur_ratio = rgb.width / rgb.height
                        if cur_ratio > target_ratio:
                            new_w = int(rgb.height * target_ratio)
                            left = (rgb.width - new_w) // 2
                            rgb = rgb.crop((left, 0, left + new_w, rgb.height))
                        elif cur_ratio < target_ratio:
                            new_h = int(rgb.width / target_ratio)
                            top = (rgb.height - new_h) // 2
                            rgb = rgb.crop((0, top, rgb.width, top + new_h))
                        rgb = rgb.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
                        rgb.save(dest_png, format="PNG")
                    return True
                except Exception:
                    continue
        except Exception as exc:
            print(f"[03_media_resolver] Wikimedia error for {q!r}: {exc}")
    return False


def _fetch_pexels_highres_photo(query: str, dest_png: Path) -> bool:
    if not PEXELS_API_KEY or not query.strip():
        return False
    print(f"[03_media_resolver] Pexels photo search: {query.strip()!r}")
    try:
        resp = requests.get(
            "https://api.pexels.com/v1/search",
            headers={"Authorization": PEXELS_API_KEY},
            params={"query": query.strip(), "orientation": "landscape", "per_page": 6},
            timeout=15,
        )
        if resp.status_code != 200:
            return False
        for photo in resp.json().get("photos", []):
            if (photo.get("width") or 0) < 1200:
                continue
            src_url = (photo.get("src") or {}).get("large2x") or (photo.get("src") or {}).get("original")
            if not src_url:
                continue
            dl = requests.get(src_url, timeout=20)
            if dl.status_code == 200 and dl.content:
                _save_cropped_1080p_png(dl.content, dest_png, apply_crop=False)
                return True
    except Exception as exc:
        print(f"[03_media_resolver] Pexels photo failed: {exc}")
    return False


def _fetch_nvidia_flux(full_prompt: str) -> bytes:
    global _NVIDIA_TIMED_OUT
    if not NVIDIA_API_KEY:
        raise RuntimeError("NVIDIA_API_KEY is not configured.")
    if _NVIDIA_TIMED_OUT:
        raise RuntimeError("Skipping NVIDIA NIM after earlier timeout in this run.")

    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Accept": "application/json",
    }

    last_err: Exception | None = None
    all_timed_out = True
    for endpoint, params in NVIDIA_FLUX_ENDPOINTS:
        model_tag = endpoint.rsplit("/", 1)[-1]
        payload = {"prompt": full_prompt, **params}
        try:
            print(f"[03_media_resolver] Requesting NVIDIA NIM ({model_tag})...")
            resp = requests.post(endpoint, headers=headers, json=payload, timeout=15)
            all_timed_out = False
            if resp.status_code != 200:
                raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:250]}")
            data = resp.json()
            if "artifacts" in data and data["artifacts"]:
                b64 = data["artifacts"][0].get("base64")
                if b64:
                    return base64.b64decode(b64)
            if "image" in data and data["image"]:
                return base64.b64decode(data["image"])
            raise RuntimeError(f"Unexpected NVIDIA NIM response keys: {list(data.keys())}")
        except requests.Timeout as exc:
            last_err = exc
            print(f"[03_media_resolver] NVIDIA NIM ({model_tag}) timed out: {exc}")
        except Exception as exc:
            all_timed_out = False
            last_err = exc
            print(f"[03_media_resolver] NVIDIA NIM ({model_tag}) failed: {exc}")

    if all_timed_out:
        _NVIDIA_TIMED_OUT = True
    raise RuntimeError(f"All NVIDIA NIM endpoints failed: {last_err}")


def _fetch_pollinations(full_prompt: str, seed: int) -> bytes:
    global _LAST_POLLINATIONS_TS
    encoded = quote(full_prompt, safe="")
    url = (
        f"https://image.pollinations.ai/prompt/{encoded}"
        f"?width={WIDTH}&height={HEIGHT}&nologo=true&seed={seed}"
    )
    last_err: Exception | None = None
    for attempt in range(1, 9):
        elapsed = time.time() - _LAST_POLLINATIONS_TS
        if _LAST_POLLINATIONS_TS > 0 and elapsed < 47.0:
            cooldown = int(47.0 - elapsed) + 1
            print(f"[03_media_resolver] Waiting {cooldown}s for Pollinations free-tier cooldown...")
            time.sleep(cooldown)

        print(f"[03_media_resolver] Requesting Pollinations (attempt {attempt}/8)...")
        try:
            resp = requests.get(url, timeout=60)
            _LAST_POLLINATIONS_TS = time.time()
            if resp.status_code == 200 and resp.content:
                return resp.content
            last_err = RuntimeError(f"Pollinations HTTP {resp.status_code}: {resp.text[:200]}")
            if resp.status_code in (402, 429, 500, 502, 503, 504) and attempt < 8:
                match = re.search(r"Retry after\s+(\d+)s", resp.text, re.IGNORECASE)
                if match:
                    wait_sec = max(int(match.group(1)) + 4, 48)
                elif resp.status_code in (402, 429):
                    wait_sec = 48
                else:
                    wait_sec = 20
                print(f"[03_media_resolver] Pollinations throttled ({resp.status_code}), retrying in {wait_sec}s...")
                time.sleep(wait_sec)
                continue
            raise last_err
        except requests.RequestException as exc:
            _LAST_POLLINATIONS_TS = time.time()
            last_err = exc
            if attempt < 8:
                time.sleep(10)
                continue
            raise
    raise RuntimeError(f"Pollinations failed: {last_err}")


def _fetch_gemini_image(full_prompt: str) -> bytes:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=GEMINI_API_KEY)
    for model_name in ("gemini-3.1-flash-image", "gemini-2.5-flash-image", "gemini-3.1-flash-lite-image"):
        try:
            print(f"[03_media_resolver] Requesting Gemini image ({model_name})...")
            resp = client.models.generate_content(
                model=model_name,
                contents=full_prompt,
                config=types.GenerateContentConfig(response_modalities=["IMAGE"]),
            )
            for part in resp.candidates[0].content.parts:
                if getattr(part, "inline_data", None) and part.inline_data.data:
                    return part.inline_data.data
        except Exception as exc:
            print(f"[03_media_resolver] Gemini image ({model_name}) failed: {exc}")
    raise RuntimeError("All Gemini image fallback models failed.")


def _generate_3d_diorama_png(prompt_base: str, dest_png: Path, seed: int) -> None:
    full_prompt = f"{prompt_base.strip()}{STYLE_SUFFIX_DIORAMA}"
    try:
        img_bytes = _fetch_nvidia_flux(full_prompt)
    except Exception as nvidia_exc:
        print(f"[03_media_resolver] NVIDIA fallback triggered ({nvidia_exc})")
        try:
            img_bytes = _fetch_pollinations(full_prompt, seed)
        except Exception as poll_exc:
            print(f"[03_media_resolver] Pollinations failed ({poll_exc}); trying Gemini image...")
            img_bytes = _fetch_gemini_image(full_prompt)

    _save_cropped_1080p_png(img_bytes, dest_png, apply_crop=True)
    print(f"[03_media_resolver] Saved 1080p 3D PNG (6% cropped): {dest_png.name}")


def _resolve_shot_media(shot: Shot) -> tuple[str, str]:
    seed = 3000 + shot.shot_id
    diorama_base = (
        shot.diorama_prompt.strip()
        or f"dark atmospheric 3D scene depicting {shot.subject_noun}, forensic thriller environment"
    )

    if shot.template in ("Cyber3DPhoneScene", "Network3DGlobeScene"):
        # Pure WebGL ThreeCanvas scenes require zero scraped media
        return "", "none"

    if shot.template == "RealBrollScene":
        query = shot.yt_search_query.strip() or shot.subject_noun
        key = _digest(f"RealBrollScene|v3|{query}|{diorama_base}")
        mp4_path = MEDIA_CACHE_DIR / f"{key}.mp4"
        png_path = MEDIA_CACHE_DIR / f"{key}.png"

        if _probe_video_valid(mp4_path):
            print(f"[03_media_resolver] Shot {shot.shot_id:02d} Pexels video cache hit: {mp4_path.name}")
            return mp4_path.relative_to(BASE_DIR).as_posix(), "video"
        if png_path.exists() and png_path.stat().st_size > 0:
            print(f"[03_media_resolver] Shot {shot.shot_id:02d} B-roll 3D fallback cache hit: {png_path.name}")
            return png_path.relative_to(BASE_DIR).as_posix(), "image"

        if _fetch_pexels_video(query, mp4_path):
            return mp4_path.relative_to(BASE_DIR).as_posix(), "video"

        print(f"[03_media_resolver] Shot {shot.shot_id:02d} RealBrollScene generating clean 3D scene...")
        _generate_3d_diorama_png(diorama_base, png_path, seed)
        return png_path.relative_to(BASE_DIR).as_posix(), "image"

    if shot.template == "HighResEvidenceScene":
        key = _digest(f"HighResEvidenceScene|v3|{shot.photo_search_query}|{shot.subject_noun}|{diorama_base}")
        png_path = MEDIA_CACHE_DIR / f"{key}.png"
        if png_path.exists() and png_path.stat().st_size > 0:
            print(f"[03_media_resolver] Shot {shot.shot_id:02d} high-res evidence cache hit: {png_path.name}")
            return png_path.relative_to(BASE_DIR).as_posix(), "image"

        queries = [q for q in (shot.photo_search_query, shot.subject_noun) if q.strip()]
        if _fetch_wikimedia_highres_photo(queries, png_path):
            return png_path.relative_to(BASE_DIR).as_posix(), "image"
        if _fetch_pexels_highres_photo(shot.photo_search_query or shot.subject_noun, png_path):
            return png_path.relative_to(BASE_DIR).as_posix(), "image"

        print(f"[03_media_resolver] Shot {shot.shot_id:02d} HighResEvidenceScene falling back to 1080p 3D forensic photo...")
        _generate_3d_diorama_png(
            f"full-bleed forensic photograph of {shot.subject_noun}, {diorama_base}",
            png_path,
            seed,
        )
        return png_path.relative_to(BASE_DIR).as_posix(), "image"

    # Diorama3DScene -> full-bleed 1920x1080 3D scene
    key = _digest(f"Diorama3DScene|v3|{diorama_base}")
    png_path = MEDIA_CACHE_DIR / f"{key}.png"
    if png_path.exists() and png_path.stat().st_size > 0:
        print(f"[03_media_resolver] Shot {shot.shot_id:02d} diorama cache hit: {png_path.name}")
        return png_path.relative_to(BASE_DIR).as_posix(), "image"

    _generate_3d_diorama_png(diorama_base, png_path, seed)
    return png_path.relative_to(BASE_DIR).as_posix(), "image"


def run_media_resolver() -> None:
    """Resolve watermark-free high-res media for all shots and prune orphaned cache files."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run 01_script_director.py first."
        )

    MEDIA_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )

    for shot in storyboard.shots:
        rel_path, media_type = _resolve_shot_media(shot)
        shot.media_path = rel_path
        shot.media_type = media_type  # type: ignore[assignment]
        print(
            f"[03_media_resolver] Shot {shot.shot_id:02d} ({shot.template}) -> "
            f"{shot.media_type}: {shot.media_path or 'WebGL-native'}"
        )

    LATEST_STORYBOARD_PATH.write_text(
        storyboard.model_dump_json(indent=2), encoding="utf-8"
    )
    print(f"[03_media_resolver] Updated {LATEST_STORYBOARD_PATH}.")
    prune_orphaned_cache()


if __name__ == "__main__":
    run_media_resolver()
