"""Stage 5: Master final_30s.mp4 with film grain, vignette, ASS subs, ducked drone, and SFX."""

import subprocess
from pathlib import Path

from config import (
    AUDIO_CACHE_DIR,
    BASE_DIR,
    DRONES_DIR,
    FPS,
    HEIGHT,
    LATEST_STORYBOARD_PATH,
    MASTER_ASS_PATH,
    OVERLAYS_DIR,
    RAW_VIDEO_CACHE_DIR,
    SFX_DIR,
    WIDTH,
)
from schema import Storyboard

VOICE_FULL_PATH = AUDIO_CACHE_DIR / "voice_full.mp3"
VISUAL_RAW_PATH = RAW_VIDEO_CACHE_DIR / "visual_raw.mp4"
FINAL_OUTPUT_PATH = BASE_DIR / "final_30s.mp4"


def _probe_duration(media_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(media_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not result.stdout.strip():
        raise RuntimeError(f"ffprobe failed on {media_path}: {result.stderr.strip()}")
    return float(result.stdout.strip())


def _concat_voice_tracks(storyboard: Storyboard) -> float:
    shot_mp3s: list[Path] = []
    for shot in storyboard.shots:
        mp3_path = AUDIO_CACHE_DIR / f"shot_{shot.shot_id:02d}.mp3"
        if not mp3_path.exists() or mp3_path.stat().st_size == 0:
            raise FileNotFoundError(
                f"Missing shot audio {mp3_path}. Run 02_voice_and_subs.py first."
            )
        shot_mp3s.append(mp3_path)

    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"]
    filter_inputs: list[str] = []
    for idx, mp3 in enumerate(shot_mp3s):
        cmd.extend(["-i", str(mp3)])
        filter_inputs.append(f"[{idx}:a]aformat=sample_rates=44100:channel_layouts=stereo[a{idx}]")

    concat_labels = "".join(f"[a{i}]" for i in range(len(shot_mp3s)))
    filter_complex = (
        ";".join(filter_inputs)
        + f";{concat_labels}concat=n={len(shot_mp3s)}:v=0:a=1[vfull]"
    )
    cmd.extend(
        [
            "-filter_complex",
            filter_complex,
            "-map",
            "[vfull]",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(VOICE_FULL_PATH),
        ]
    )
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not VOICE_FULL_PATH.exists():
        raise RuntimeError(f"Failed concatenating voice tracks: {result.stderr.strip()}")

    duration = _probe_duration(VOICE_FULL_PATH)
    print(f"[05_ffmpeg_master] Built {VOICE_FULL_PATH} ({duration:.3f}s)")
    return duration


def _escape_ass_filter_path(path: Path) -> str:
    rel = path.relative_to(BASE_DIR).as_posix()
    return rel.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def master_video() -> Path:
    """Composite visuals, film grain, vignette, ASS subtitles, ducked drone, and timed SFX."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(f"Missing storyboard: {LATEST_STORYBOARD_PATH}")
    if not VISUAL_RAW_PATH.exists() or VISUAL_RAW_PATH.stat().st_size == 0:
        raise FileNotFoundError(
            f"Missing raw video: {VISUAL_RAW_PATH}. Run 04_render_remotion.py first."
        )
    if not MASTER_ASS_PATH.exists():
        raise FileNotFoundError(
            f"Missing subtitles: {MASTER_ASS_PATH}. Run 02_voice_and_subs.py first."
        )

    drone_path = DRONES_DIR / "tension_bed.mp3"
    grain_path = OVERLAYS_DIR / "film_grain.mp4"
    for req in (drone_path, grain_path):
        if not req.exists() or req.stat().st_size == 0:
            raise FileNotFoundError(f"Missing static asset {req}. Run setup_assets.py first.")

    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )
    voice_duration = _concat_voice_tracks(storyboard)
    video_duration = _probe_duration(VISUAL_RAW_PATH)
    target_duration = min(voice_duration, video_duration) if video_duration > 0 else voice_duration

    cmd: list[str] = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "warning",
        "-i",
        VISUAL_RAW_PATH.relative_to(BASE_DIR).as_posix(),
        "-stream_loop",
        "-1",
        "-i",
        grain_path.relative_to(BASE_DIR).as_posix(),
        "-i",
        VOICE_FULL_PATH.relative_to(BASE_DIR).as_posix(),
        "-stream_loop",
        "-1",
        "-i",
        drone_path.relative_to(BASE_DIR).as_posix(),
    ]

    sfx_filter_parts: list[str] = []
    sfx_labels: list[str] = []
    cursor_sec = 0.0
    for idx, shot in enumerate(storyboard.shots):
        sfx_file = SFX_DIR / f"{shot.sfx_cue}.wav"
        if not sfx_file.exists():
            raise FileNotFoundError(f"Missing SFX file {sfx_file}. Run setup_assets.py first.")
        input_index = 4 + idx
        cmd.extend(["-i", sfx_file.relative_to(BASE_DIR).as_posix()])

        delay_ms = max(0, int(round(cursor_sec * 1000)))
        label = f"sfx_{idx}"
        sfx_filter_parts.append(
            f"[{input_index}:a]aformat=sample_rates=44100:channel_layouts=stereo,"
            f"adelay={delay_ms}:all=1,volume=0.75[{label}]"
        )
        sfx_labels.append(f"[{label}]")
        cursor_sec += shot.actual_duration_sec

    ass_rel = _escape_ass_filter_path(MASTER_ASS_PATH)

    video_chain = (
        f"[0:v]setpts=PTS-STARTPTS,fps={FPS},format=yuv420p,setsar=1[vbase];"
        f"[1:v]scale={WIDTH}:{HEIGHT},fps={FPS},format=yuv420p,setsar=1,setpts=PTS-STARTPTS[vgrain];"
        f"[vbase][vgrain]blend=all_mode=overlay:all_opacity=0.14:shortest=1,"
        f"vignette=PI/4,ass='{ass_rel}'[vout]"
    )

    audio_chain_parts = [
        "[2:a]aformat=sample_rates=44100:channel_layouts=stereo,asplit=2[voice_main][voice_sc]",
        (
            f"[3:a]atrim=0:{voice_duration:.3f},asetpts=PTS-STARTPTS,"
            f"aformat=sample_rates=44100:channel_layouts=stereo,volume=-22dB[drone_att]"
        ),
        "[drone_att][voice_sc]sidechaincompress=threshold=0.02:ratio=6:attack=25:release=350[drone_ducked]",
        *sfx_filter_parts,
        (
            f"[voice_main][drone_ducked]{''.join(sfx_labels)}"
            f"amix=inputs={2 + len(sfx_labels)}:duration=first:dropout_transition=0:normalize=0[aout]"
        ),
    ]

    filter_complex = f"{video_chain};{';'.join(audio_chain_parts)}"
    cmd.extend(
        [
            "-filter_complex",
            filter_complex,
            "-map",
            "[vout]",
            "-map",
            "[aout]",
            "-c:v",
            "libx264",
            "-crf",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            FINAL_OUTPUT_PATH.name,
        ]
    )

    print(f"[05_ffmpeg_master] Mastering {FINAL_OUTPUT_PATH.name}...")
    result = subprocess.run(cmd, cwd=BASE_DIR, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg mastering failed:\n{result.stderr}")
    if not FINAL_OUTPUT_PATH.exists() or FINAL_OUTPUT_PATH.stat().st_size == 0:
        raise RuntimeError(f"Final output missing or empty: {FINAL_OUTPUT_PATH}")

    final_dur = _probe_duration(FINAL_OUTPUT_PATH)
    print(
        f"[05_ffmpeg_master] Mastered {FINAL_OUTPUT_PATH} "
        f"({final_dur:.3f}s, {FINAL_OUTPUT_PATH.stat().st_size} bytes)"
    )
    return FINAL_OUTPUT_PATH


if __name__ == "__main__":
    master_video()
