"""Stage 4 (V7): Stage storyboard props and render Cinema 3D scenes via Remotion."""

import json
import os
import shutil
import subprocess
from pathlib import Path

from config import BASE_DIR, CACHE_DIR, LATEST_STORYBOARD_PATH, RAW_VIDEO_CACHE_DIR
from schema import Storyboard

REMOTION_DIR = BASE_DIR / "remotion_studio"
REMOTION_PUBLIC_ASSETS_DIR = REMOTION_DIR / "public" / "assets"
REMOTION_PROPS_PATH = REMOTION_DIR / "props.json"
VISUAL_RAW_PATH = RAW_VIDEO_CACHE_DIR / "visual_raw.mp4"


def stage_assets_and_props(storyboard: Storyboard) -> Path:
    """Write Remotion props.json cleanly (clearing any stale staged public assets)."""
    if REMOTION_PUBLIC_ASSETS_DIR.exists():
        shutil.rmtree(REMOTION_PUBLIC_ASSETS_DIR)
    REMOTION_PUBLIC_ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    props_data = storyboard.model_dump()
    REMOTION_PROPS_PATH.write_text(
        json.dumps(props_data, indent=2), encoding="utf-8"
    )
    print(f"[04_render_remotion] Wrote {len(props_data['shots'])} beats to {REMOTION_PROPS_PATH}")
    return REMOTION_PROPS_PATH


def render_remotion() -> Path:
    """Render MainComposition to cache/raw_video/visual_raw.mp4 using local temp dir."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run stages 01-02 first."
        )

    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )
    RAW_VIDEO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    stage_assets_and_props(storyboard)

    local_tmp = CACHE_DIR / "remotion_tmp"
    if local_tmp.exists():
        shutil.rmtree(local_tmp, ignore_errors=True)
    local_tmp.mkdir(parents=True, exist_ok=True)

    env = os.environ.copy()
    env["TEMP"] = str(local_tmp)
    env["TMP"] = str(local_tmp)

    npx_bin = shutil.which("npx") or "npx"
    cmd = [
        npx_bin,
        "remotion",
        "render",
        "MainComposition",
        "../cache/raw_video/visual_raw.mp4",
        "--props=./props.json",
        "--codec=h264",
        "--pixel-format=yuv420p",
        "--concurrency=4",
    ]
    print(f"[04_render_remotion] Running: {' '.join(cmd)}")
    try:
        result = subprocess.run(cmd, cwd=REMOTION_DIR, env=env)
        if result.returncode != 0:
            raise RuntimeError(f"Remotion render failed with exit code {result.returncode}.")
        if not VISUAL_RAW_PATH.exists() or VISUAL_RAW_PATH.stat().st_size == 0:
            raise RuntimeError(f"Expected rendered video missing or empty: {VISUAL_RAW_PATH}")
    finally:
        shutil.rmtree(local_tmp, ignore_errors=True)

    print(f"[04_render_remotion] Render complete: {VISUAL_RAW_PATH}")
    return VISUAL_RAW_PATH


if __name__ == "__main__":
    render_remotion()
