"""Generate valid placeholder audio drones, SFX, and film grain overlays via FFmpeg."""

import subprocess
from pathlib import Path

from config import (
    AUDIO_CACHE_DIR,
    DRONES_DIR,
    FPS,
    HEIGHT,
    IMAGES_CACHE_DIR,
    MEDIA_CACHE_DIR,
    OVERLAYS_DIR,
    RAW_VIDEO_CACHE_DIR,
    SCRIPTS_CACHE_DIR,
    SFX_DIR,
    WIDTH,
)


def ensure_directories() -> None:
    """Create the required cache and assets directory tree."""
    for directory in (
        SCRIPTS_CACHE_DIR,
        AUDIO_CACHE_DIR,
        IMAGES_CACHE_DIR,
        MEDIA_CACHE_DIR,
        RAW_VIDEO_CACHE_DIR,
        DRONES_DIR,
        SFX_DIR,
        OVERLAYS_DIR,
    ):
        directory.mkdir(parents=True, exist_ok=True)


def _is_populated(path: Path) -> bool:
    return path.exists() and path.stat().st_size > 0


def _run_ffmpeg(args: list[str], output_path: Path) -> None:
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *args, str(output_path)]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not _is_populated(output_path):
        raise RuntimeError(
            f"FFmpeg failed creating {output_path}: {result.stderr.strip()}"
        )


def generate_assets() -> None:
    """Create placeholder drone, SFX WAVs (including pop & shutter), and film grain MP4."""
    ensure_directories()

    drone_path = DRONES_DIR / "tension_bed.mp3"
    if not _is_populated(drone_path):
        print(f"[setup_assets] Generating {drone_path}...")
        _run_ffmpeg(
            [
                "-f",
                "lavfi",
                "-i",
                "sine=frequency=55:duration=60,lowpass=f=180,volume=0.35",
                "-f",
                "lavfi",
                "-i",
                "anoisesrc=color=brown:duration=60,lowpass=f=140,volume=0.2",
                "-filter_complex",
                "[0:a][1:a]amix=inputs=2:duration=longest,afade=t=in:st=0:d=2,afade=t=out:st=58:d=2",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
            ],
            drone_path,
        )

    sfx_specs: dict[Path, list[str]] = {
        SFX_DIR / "sub_drop.wav": [
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=90:duration=1.5",
            "-af",
            "asetrate=44100*0.65,aresample=44100,afade=t=in:st=0:d=0.02,afade=t=out:st=0.25:d=1.25,volume=0.8",
        ],
        SFX_DIR / "whoosh.wav": [
            "-f",
            "lavfi",
            "-i",
            "anoisesrc=color=pink:duration=0.8",
            "-af",
            "bandpass=f=900:w=600,afade=t=in:st=0:d=0.25,afade=t=out:st=0.3:d=0.5,volume=0.7",
        ],
        SFX_DIR / "pop.wav": [
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=620:duration=0.16",
            "-af",
            "asetrate=44100*1.25,aresample=44100,afade=t=in:st=0:d=0.008,afade=t=out:st=0.03:d=0.13,volume=0.75",
        ],
        SFX_DIR / "shutter.wav": [
            "-f",
            "lavfi",
            "-i",
            "anoisesrc=color=white:duration=0.22",
            "-af",
            "bandpass=f=2400:w=1600,tremolo=f=16:d=0.95,afade=t=in:st=0:d=0.005,afade=t=out:st=0.08:d=0.14,volume=0.75",
        ],
        SFX_DIR / "keystroke.wav": [
            "-f",
            "lavfi",
            "-i",
            "anoisesrc=color=white:duration=0.28",
            "-af",
            "bandpass=f=2800:w=1400,tremolo=f=22:d=0.95,afade=t=in:st=0:d=0.005,afade=t=out:st=0.12:d=0.16,volume=0.65",
        ],
        SFX_DIR / "paper_rustle.wav": [
            "-f",
            "lavfi",
            "-i",
            "anoisesrc=color=white:duration=0.6",
            "-af",
            "highpass=f=1800,lowpass=f=6500,afade=t=in:st=0:d=0.05,afade=t=out:st=0.15:d=0.45,volume=0.55",
        ],
        SFX_DIR / "glitch.wav": [
            "-f",
            "lavfi",
            "-i",
            "anoisesrc=color=white:duration=0.45",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=1480:duration=0.45",
            "-filter_complex",
            "[0:a]bandpass=f=3200:w=1200,volume=0.4[n];[1:a]tremolo=f=28:d=0.9,volume=0.35[t];[n][t]amix=inputs=2:duration=shortest,afade=t=out:st=0.2:d=0.25",
        ],
    }

    for path, args in sfx_specs.items():
        if not _is_populated(path):
            print(f"[setup_assets] Generating {path}...")
            _run_ffmpeg([*args, "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le"], path)

    grain_path = OVERLAYS_DIR / "film_grain.mp4"
    if not _is_populated(grain_path):
        print(f"[setup_assets] Generating {grain_path}...")
        _run_ffmpeg(
            [
                "-f",
                "lavfi",
                "-i",
                f"color=c=#181A20:s={WIDTH}x{HEIGHT}:r={FPS}:d=10",
                "-vf",
                "noise=alls=22:allf=t+u,format=yuv420p",
                "-c:v",
                "libx264",
                "-preset",
                "fast",
                "-crf",
                "20",
                "-pix_fmt",
                "yuv420p",
            ],
            grain_path,
        )

    print("[setup_assets] All placeholder assets verified.")


if __name__ == "__main__":
    generate_assets()
