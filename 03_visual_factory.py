"""Stage 3: Generate & cache 16:9 visuals via NVIDIA FLUX / Pollinations and local rembg cutouts."""

import base64
import hashlib
import re
import time
from io import BytesIO
from pathlib import Path
from urllib.parse import quote

import requests
from PIL import Image, ImageEnhance, ImageFilter
from rembg import new_session, remove as rembg_remove

from config import (
    BASE_DIR,
    GEMINI_API_KEY,
    HEIGHT,
    IMAGES_CACHE_DIR,
    LATEST_STORYBOARD_PATH,
    NVIDIA_API_KEY,
    WIDTH,
)
from schema import Storyboard

STYLE_SUFFIX_HUMAN = (
    ", dark noir graphic novel character portrait, semi-realistic stylized human, "
    "sharp dramatic shadows, moody amber and slate rim lighting, waist-up shot, "
    "isolated on solid dark background #0B0E14, zero text, high contrast"
)

STYLE_SUFFIX_ARCHIVAL = (
    ", aged forensic case file document and crime scene map aesthetic, "
    "dark desaturated slate tones, moody overhead desk spotlight, high detail, "
    "zero gibberish text"
)

NVIDIA_FLUX_ENDPOINTS = (
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell",
        {"width": 1344, "height": 768, "steps": 4},
        False,
    ),
    (
        "https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-dev",
        {"width": 1344, "height": 768, "steps": 20, "cfg_scale": 3.5},
        False,
    ),
)

_REMBG_SESSION = None
_NVIDIA_TIMED_OUT = False
_LAST_POLLINATIONS_TS = 0.0


def _get_rembg_session():
    global _REMBG_SESSION
    if _REMBG_SESSION is None:
        _REMBG_SESSION = new_session("u2net")
    return _REMBG_SESSION


def _prompt_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _save_as_1080p_png(image_bytes: bytes, output_path: Path) -> None:
    with Image.open(BytesIO(image_bytes)) as img:
        converted = img.convert("RGB")
        if converted.size != (WIDTH, HEIGHT):
            converted = converted.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
        converted.save(output_path, format="PNG")


def _generate_slate_texture(output_path: Path, seed: int) -> None:
    """Create a subtle dark textured slate background locally for CaseQuoteScene."""
    base = Image.new("RGB", (WIDTH, HEIGHT), (11, 14, 20))
    noise = Image.effect_noise((WIDTH, HEIGHT), 10.0).convert("RGB")
    blended = Image.blend(base, noise, alpha=0.06)

    # Subtle radial vignette darker toward corners
    px = blended.load()
    cx, cy = WIDTH / 2.0, HEIGHT / 2.0
    max_dist_sq = cx * cx + cy * cy
    if px is not None:
        # Fast deterministic horizontal/vertical shading via low-res mask resize
        mask = Image.new("L", (192, 108), 0)
        mpx = mask.load()
        if mpx is not None:
            for y in range(108):
                for x in range(192):
                    dx = (x - 96) / 96.0
                    dy = (y - 54) / 54.0
                    dist = min(1.0, (dx * dx * 0.8 + dy * dy * 0.9) ** 0.5)
                    val = int(255 * (1.0 - 0.55 * dist))
                    mpx[x, y] = max(90, min(255, val))
        mask_full = mask.resize((WIDTH, HEIGHT), Image.Resampling.BILINEAR)
        dark = Image.new("RGB", (WIDTH, HEIGHT), (6, 8, 12))
        blended = Image.composite(blended, dark, mask_full)

    blended.save(output_path, format="PNG")


def _fetch_nvidia_flux(full_prompt: str, seed: int) -> bytes:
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
    for endpoint, params, include_seed in NVIDIA_FLUX_ENDPOINTS:
        model_tag = endpoint.rsplit("/", 1)[-1]
        payload = {"prompt": full_prompt, **params}
        if include_seed:
            payload["seed"] = seed
        try:
            print(f"[03_visual_factory] Requesting NVIDIA NIM ({model_tag})...")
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
            print(f"[03_visual_factory] NVIDIA NIM ({model_tag}) failed: {exc}")
        except Exception as exc:
            all_timed_out = False
            last_err = exc
            print(f"[03_visual_factory] NVIDIA NIM ({model_tag}) failed: {exc}")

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
            print(f"[03_visual_factory] Waiting {cooldown}s for Pollinations free-tier cooldown...")
            time.sleep(cooldown)

        print(f"[03_visual_factory] Falling back to Pollinations image endpoint (attempt {attempt}/8)...")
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
                print(f"[03_visual_factory] Pollinations throttled ({resp.status_code}), retrying in {wait_sec}s...")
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
            print(f"[03_visual_factory] Falling back to Gemini image ({model_name})...")
            resp = client.models.generate_content(
                model=model_name,
                contents=full_prompt,
                config=types.GenerateContentConfig(response_modalities=["IMAGE"]),
            )
            for part in resp.candidates[0].content.parts:
                if getattr(part, "inline_data", None) and part.inline_data.data:
                    return part.inline_data.data
        except Exception as exc:
            print(f"[03_visual_factory] Gemini image ({model_name}) failed: {exc}")
    raise RuntimeError("All Gemini image fallback models failed.")


def _generate_or_load_raw_image(full_prompt: str, seed: int) -> tuple[Path, str]:
    digest = _prompt_hash(full_prompt)
    raw_path = IMAGES_CACHE_DIR / f"{digest}.png"

    if raw_path.exists() and raw_path.stat().st_size > 0:
        print(f"[03_visual_factory] Raw image cache hit: {raw_path.name}")
        return raw_path, digest

    try:
        img_bytes = _fetch_nvidia_flux(full_prompt, seed)
    except Exception as nvidia_exc:
        print(f"[03_visual_factory] NVIDIA fallback triggered ({nvidia_exc})")
        try:
            img_bytes = _fetch_pollinations(full_prompt, seed)
        except Exception as poll_exc:
            print(f"[03_visual_factory] Pollinations failed ({poll_exc}); trying Gemini image fallback...")
            img_bytes = _fetch_gemini_image(full_prompt)

    _save_as_1080p_png(img_bytes, raw_path)
    print(f"[03_visual_factory] Saved raw image: {raw_path.name}")
    return raw_path, digest


def _ensure_human_variants(raw_path: Path, digest: str) -> Path:
    cutout_path = IMAGES_CACHE_DIR / f"{digest}_cutout.png"
    bg_path = IMAGES_CACHE_DIR / f"{digest}_bg.png"

    if cutout_path.exists() and cutout_path.stat().st_size > 0:
        print(f"[03_visual_factory] Cutout cache hit: {cutout_path.name}")
    else:
        print(f"[03_visual_factory] Running rembg on {raw_path.name}...")
        with Image.open(raw_path) as src_img:
            cutout = rembg_remove(src_img.convert("RGBA"), session=_get_rembg_session())
            cutout.save(cutout_path, format="PNG")

    if bg_path.exists() and bg_path.stat().st_size > 0:
        print(f"[03_visual_factory] Blurred BG cache hit: {bg_path.name}")
    else:
        with Image.open(raw_path) as src_img:
            blurred = src_img.convert("RGB").filter(ImageFilter.GaussianBlur(radius=14))
            darkened = ImageEnhance.Brightness(blurred).enhance(0.42)
            darkened.save(bg_path, format="PNG")

    return cutout_path


def run_visual_factory() -> None:
    """Generate and cache visuals + rembg cutouts, updating image_path in latest_storyboard.json."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run 01_script_director.py first."
        )

    IMAGES_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )

    for shot in storyboard.shots:
        seed = 1000 + shot.shot_id
        if shot.template == "HumanCutoutScene":
            full_prompt = f"{shot.visual_prompt.strip()}{STYLE_SUFFIX_HUMAN}"
            raw_path, digest = _generate_or_load_raw_image(full_prompt, seed)
            resolved_path = _ensure_human_variants(raw_path, digest)
        elif shot.template in ("ArchivalHighlightScene", "MapRouteScene"):
            full_prompt = f"{shot.visual_prompt.strip()}{STYLE_SUFFIX_ARCHIVAL}"
            resolved_path, _ = _generate_or_load_raw_image(full_prompt, seed)
        else:
            # CaseQuoteScene: deterministic subtle dark textured slate background (zero gibberish text)
            slate_key = f"CaseQuoteScene::dark_slate_v1::{shot.shot_id}"
            digest = _prompt_hash(slate_key)
            resolved_path = IMAGES_CACHE_DIR / f"{digest}.png"
            if resolved_path.exists() and resolved_path.stat().st_size > 0:
                print(f"[03_visual_factory] Slate BG cache hit: {resolved_path.name}")
            else:
                print(f"[03_visual_factory] Generating dark slate BG: {resolved_path.name}")
                _generate_slate_texture(resolved_path, seed)

        shot.image_path = resolved_path.relative_to(BASE_DIR).as_posix()
        print(f"[03_visual_factory] Shot {shot.shot_id:02d} ({shot.template}) -> {shot.image_path}")

    LATEST_STORYBOARD_PATH.write_text(
        storyboard.model_dump_json(indent=2), encoding="utf-8"
    )
    print(f"[03_visual_factory] Updated {LATEST_STORYBOARD_PATH}.")


if __name__ == "__main__":
    run_visual_factory()
