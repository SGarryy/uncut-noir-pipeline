"""Stage 4: Stage cached visual assets into Remotion public/ and render visual_raw.mp4."""

import json
import shutil
import subprocess
from pathlib import Path

from config import BASE_DIR, LATEST_STORYBOARD_PATH, RAW_VIDEO_CACHE_DIR
from schema import Storyboard

REMOTION_DIR = BASE_DIR / "remotion_studio"
REMOTION_PUBLIC_ASSETS_DIR = REMOTION_DIR / "public" / "assets"
REMOTION_PROPS_PATH = REMOTION_DIR / "props.json"
VISUAL_RAW_PATH = RAW_VIDEO_CACHE_DIR / "visual_raw.mp4"


def _copy_asset(src_path: Path, dest_dir: Path) -> str:
    if not src_path.exists() or src_path.stat().st_size == 0:
        raise FileNotFoundError(f"Referenced visual asset missing or empty: {src_path}")
    dest_path = dest_dir / src_path.name
    shutil.copy2(src_path, dest_path)
    return f"assets/{src_path.name}"


def stage_assets_and_props(storyboard: Storyboard) -> Path:
    """Copy cached images into remotion_studio/public/assets/ and write props.json."""
    if REMOTION_PUBLIC_ASSETS_DIR.exists():
        shutil.rmtree(REMOTION_PUBLIC_ASSETS_DIR)
    REMOTION_PUBLIC_ASSETS_DIR.mkdir(parents=True, exist_ok=True)

    props_data = storyboard.model_dump()
    for shot in props_data["shots"]:
        rel_path = (shot.get("image_path") or "").strip()
        if not rel_path:
            continue

        src_path = (BASE_DIR / rel_path).resolve()
        staged_rel = _copy_asset(src_path, REMOTION_PUBLIC_ASSETS_DIR)
        shot["image_path"] = staged_rel

        # Stage companion _bg.png and _cutout.png variants if present
        name = src_path.name
        if name.endswith("_cutout.png"):
            bg_src = src_path.with_name(name.replace("_cutout.png", "_bg.png"))
            if bg_src.exists():
                _copy_asset(bg_src, REMOTION_PUBLIC_ASSETS_DIR)
        elif name.endswith(".png") and not name.endswith("_bg.png"):
            stem = src_path.stem
            for suffix in ("_cutout.png", "_bg.png"):
                variant = src_path.with_name(f"{stem}{suffix}")
                if variant.exists():
                    _copy_asset(variant, REMOTION_PUBLIC_ASSETS_DIR)

    REMOTION_PROPS_PATH.write_text(
        json.dumps(props_data, indent=2), encoding="utf-8"
    )
    print(f"[04_render_remotion] Staged assets and wrote {REMOTION_PROPS_PATH}")
    return REMOTION_PROPS_PATH


def render_remotion() -> Path:
    """Render MainComposition to cache/raw_video/visual_raw.mp4."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run stages 01-03 first."
        )

    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )
    RAW_VIDEO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    stage_assets_and_props(storyboard)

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
    ]
    print(f"[04_render_remotion] Running: {' '.join(cmd)}")
    result = subprocess.run(cmd, cwd=REMOTION_DIR)
    if result.returncode != 0:
        raise RuntimeError(f"Remotion render failed with exit code {result.returncode}.")
    if not VISUAL_RAW_PATH.exists() or VISUAL_RAW_PATH.stat().st_size == 0:
        raise RuntimeError(f"Expected rendered video missing or empty: {VISUAL_RAW_PATH}")

    print(f"[04_render_remotion] Render complete: {VISUAL_RAW_PATH}")
    return VISUAL_RAW_PATH


if __name__ == "__main__":
    render_remotion()
