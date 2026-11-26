"""Stage 3 (V4): Consistent 1080p FLUX/Pollinations visuals + optional 35s-bounded I2V + cache prune."""

import base64
import hashlib
import json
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
    WIDTH,
)
from schema import Shot, Storyboard

LOCKED_STYLE_BIBLE = (
    "dark moody 3D stylized documentary still, cinematic volumetric rim lighting, "
    "deep shadows, teal and crimson accent glow, Unreal Engine 5 and Blender Cycles "
    "render quality, sharp focus, 16:9 widescreen, no text, no watermarks"
)

NVIDIA_FLUX_ENDPOINTS = (
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev",
        {"width": 1344, "height": 768, "steps": 20, "cfg_scale": 3.5},
    ),
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell",
        {"width": 1344, "height": 768, "steps": 4},
    ),
)

_NVIDIA_TIMED_OUT = False
_LAST_POLLINATIONS_TS = 0.0
_I2V_UNAVAILABLE = False


def _digest(payload: str) -> str:
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _save_cropped_1080p_png(image_bytes: bytes, output_path: Path) -> None:
    """Save image bytes as 1920x1080 PNG after 6% center-crop to strip any corner watermarks."""
    with Image.open(BytesIO(image_bytes)) as img:
        rgb = img.convert("RGB")
        w, h = rgb.size
        if w >= 100 and h >= 100:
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
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(video_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not res.stdout.strip():
        return False
    try:
        return float(res.stdout.strip()) >= 0.5
    except ValueError:
        return False


def _normalize_video_1080p(raw_video: Path, output_path: Path) -> bool:
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(raw_video),
        "-t",
        "4",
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


def _fetch_pollinations_flux(full_prompt: str, seed: int) -> bytes:
    global _LAST_POLLINATIONS_TS
    encoded = quote(full_prompt, safe="")
    url = (
        f"https://image.pollinations.ai/prompt/{encoded}"
        f"?model=flux&width={WIDTH}&height={HEIGHT}&nologo=true&seed={seed}"
    )
    last_err: Exception | None = None
    for attempt in range(1, 9):
        elapsed = time.time() - _LAST_POLLINATIONS_TS
        if _LAST_POLLINATIONS_TS > 0 and elapsed < 47.0:
            cooldown = int(47.0 - elapsed) + 1
            print(f"[03_media_resolver] Waiting {cooldown}s for Pollinations free-tier cooldown...")
            time.sleep(cooldown)

        print(f"[03_media_resolver] Requesting Pollinations FLUX (attempt {attempt}/8)...")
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


def _attempt_free_i2v(image_path: Path, prompt: str, dest_mp4: Path) -> bool:
    """Try free HuggingFace CogVideoX Gradio I2V space within a strict 35s deadline."""
    global _I2V_UNAVAILABLE
    if _I2V_UNAVAILABLE:
        return False

    deadline = time.time() + 35.0
    space_base = "https://thudm-cogvideox-5b-space.hf.space"
    try:
        print(f"[03_media_resolver] Attempting free I2V (CogVideoX, 35s timeout) on {image_path.name}...")
        with image_path.open("rb") as f:
            up = requests.post(
                f"{space_base}/gradio_api/upload",
                files={"files": (image_path.name, f, "image/png")},
                timeout=12,
            )
        if up.status_code != 200:
            raise RuntimeError(f"Upload HTTP {up.status_code}")
        uploaded = up.json()
        if not uploaded:
            raise RuntimeError("Empty upload response")

        remaining = max(5.0, deadline - time.time())
        call_resp = requests.post(
            f"{space_base}/gradio_api/call/generate",
            json={
                "data": [
                    f"subtle cinematic camera push-in, {prompt[:160]}",
                    {"path": uploaded[0]},
                    None,
                    1.0,
                    6.0,
                ]
            },
            timeout=min(12.0, remaining),
        )
        if call_resp.status_code != 200:
            raise RuntimeError(f"Call HTTP {call_resp.status_code}")
        event_id = call_resp.json().get("event_id")
        if not event_id:
            raise RuntimeError("Missing Gradio event_id")

        remaining = max(3.0, deadline - time.time())
        stream_resp = requests.get(
            f"{space_base}/gradio_api/call/generate/{event_id}",
            timeout=remaining,
            stream=True,
        )
        video_url = None
        for raw_line in stream_resp.iter_lines(decode_unicode=True):
            if time.time() > deadline:
                raise TimeoutError("I2V exceeded 35s budget")
            if raw_line and raw_line.startswith("data: "):
                payload = json.loads(raw_line[6:])
                if isinstance(payload, list) and payload:
                    first = payload[0]
                    if isinstance(first, dict) and first.get("video", {}).get("url"):
                        video_url = first["video"]["url"]
                        break
                    if isinstance(first, dict) and first.get("url"):
                        video_url = first["url"]
                        break
        if not video_url:
            raise RuntimeError("No video URL in I2V stream")

        dl = requests.get(video_url, timeout=15)
        if dl.status_code == 200 and dl.content:
            tmp_mp4 = dest_mp4.with_name(f"{dest_mp4.stem}_i2v_raw.mp4")
            tmp_mp4.write_bytes(dl.content)
            ok = _normalize_video_1080p(tmp_mp4, dest_mp4)
            tmp_mp4.unlink(missing_ok=True)
            if ok:
                return True
    except Exception as exc:
        print(f"[03_media_resolver] I2V unavailable/timed out ({exc}); using 2.5D parallax image fallback.")
        _I2V_UNAVAILABLE = True
    return False


def _ensure_style_prompt(prompt: str) -> str:
    clean = prompt.strip().rstrip(".")
    if "Unreal Engine 5" not in clean:
        return f"{clean}, {LOCKED_STYLE_BIBLE}"
    return clean


def _resolve_shot_media(shot: Shot) -> tuple[str, str]:
    seed = 4000 + shot.shot_id
    full_prompt = _ensure_style_prompt(
        shot.diorama_prompt or f"{shot.subject_noun}, {shot.narration}"
    )
    key = _digest(f"v4|{shot.template}|{full_prompt}")
    png_path = MEDIA_CACHE_DIR / f"{key}.png"
    mp4_path = MEDIA_CACHE_DIR / f"{key}.mp4"

    if shot.template == "CinematicMotionScene" and _probe_video_valid(mp4_path):
        print(f"[03_media_resolver] Shot {shot.shot_id:02d} I2V video cache hit: {mp4_path.name}")
        return mp4_path.relative_to(BASE_DIR).as_posix(), "video"

    if png_path.exists() and png_path.stat().st_size > 0:
        print(f"[03_media_resolver] Shot {shot.shot_id:02d} plate cache hit: {png_path.name}")
    else:
        try:
            img_bytes = _fetch_nvidia_flux(full_prompt)
        except Exception as nvidia_exc:
            print(f"[03_media_resolver] NVIDIA fallback triggered ({nvidia_exc})")
            try:
                img_bytes = _fetch_pollinations_flux(full_prompt, seed)
            except Exception as poll_exc:
                print(f"[03_media_resolver] Pollinations failed ({poll_exc}); trying Gemini image...")
                img_bytes = _fetch_gemini_image(full_prompt)

        _save_cropped_1080p_png(img_bytes, png_path)
        print(f"[03_media_resolver] Saved 1080p V4 plate (6% cropped): {png_path.name}")

    if shot.template == "CinematicMotionScene":
        if _attempt_free_i2v(png_path, full_prompt, mp4_path):
            return mp4_path.relative_to(BASE_DIR).as_posix(), "video"

    return png_path.relative_to(BASE_DIR).as_posix(), "image"


def run_media_resolver() -> None:
    """Resolve consistent 1080p V4 visuals + optional I2V clips and prune orphaned cache."""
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
            f"{shot.media_type}: {shot.media_path}"
        )

    LATEST_STORYBOARD_PATH.write_text(
        storyboard.model_dump_json(indent=2), encoding="utf-8"
    )
    print(f"[03_media_resolver] Updated {LATEST_STORYBOARD_PATH}.")
    prune_orphaned_cache()


if __name__ == "__main__":
    run_media_resolver()
