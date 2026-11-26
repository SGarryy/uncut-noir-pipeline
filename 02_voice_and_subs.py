"""Stage 2: Synthesize per-shot voiceover MP3s, measure durations, and build master.ass."""

import asyncio
import hashlib
import shutil
import subprocess
from pathlib import Path

import edge_tts

from config import AUDIO_CACHE_DIR, LATEST_STORYBOARD_PATH, MASTER_ASS_PATH
from schema import Storyboard

VOICE_PROFILES: dict[str, dict[str, str]] = {
    "narrator": {
        "voice": "en-GB-RyanNeural",
        "rate": "-5%",
        "pitch": "-3Hz",
    },
    "character_a": {
        "voice": "en-US-ChristopherNeural",
        "rate": "+2%",
        "pitch": "+0Hz",
    },
}


def _audio_cache_hash(speaker: str, narration: str) -> str:
    payload = f"{speaker}\0{narration}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _probe_duration(audio_path: Path) -> float:
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(audio_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not result.stdout.strip():
        raise RuntimeError(
            f"ffprobe failed on {audio_path}: {result.stderr.strip()}"
        )
    return round(float(result.stdout.strip()), 3)


def _format_ass_time(seconds: float) -> str:
    total_cs = max(0, int(round(seconds * 100)))
    cs = total_cs % 100
    total_sec = total_cs // 100
    sec = total_sec % 60
    total_min = total_sec // 60
    minute = total_min % 60
    hour = total_min // 60
    return f"{hour}:{minute:02d}:{sec:02d}.{cs:02d}"


def _escape_ass_text(text: str) -> str:
    return (
        text.replace("\\", "\\\\")
        .replace("{", "\\{")
        .replace("}", "\\}")
        .replace("\r\n", " ")
        .replace("\n", " ")
        .strip()
    )


async def _synthesize_tts(text: str, speaker: str, output_path: Path) -> None:
    profile = VOICE_PROFILES[speaker]
    communicate = edge_tts.Communicate(
        text=text,
        voice=profile["voice"],
        rate=profile["rate"],
        pitch=profile["pitch"],
    )
    await communicate.save(str(output_path))


def _write_master_ass(storyboard: Storyboard) -> None:
    header = "\n".join(
        [
            "[Script Info]",
            "Title: Uncut Noir Documentary Subtitles",
            "ScriptType: v4.00+",
            "PlayResX: 1920",
            "PlayResY: 1080",
            "WrapStyle: 0",
            "ScaledBorderAndShadow: yes",
            "",
            "[V4+ Styles]",
            (
                "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, "
                "OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
                "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
                "Alignment, MarginL, MarginR, MarginV, Encoding"
            ),
            (
                "Style: Default,Arial,54,&H00FCFAF8,&H000000FF,&H00140E0B,"
                "&H80140E0B,-1,0,0,0,100,100,0,0,1,3,2,2,80,80,75,1"
            ),
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
    )

    events: list[str] = []
    cursor = 0.0
    for shot in storyboard.shots:
        start_str = _format_ass_time(cursor)
        cursor += shot.actual_duration_sec
        end_str = _format_ass_time(cursor)
        line_text = _escape_ass_text(shot.narration)
        events.append(f"Dialogue: 0,{start_str},{end_str},Default,,0,0,0,,{line_text}")

    MASTER_ASS_PATH.write_text(header + "\n" + "\n".join(events) + "\n", encoding="utf-8")


async def generate_voices_and_subs() -> None:
    """Generate cached shot MP3s, update durations in latest_storyboard.json, and write master.ass."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run 01_script_director.py first."
        )

    AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )

    for shot in storyboard.shots:
        digest = _audio_cache_hash(shot.speaker, shot.narration)
        cached_mp3 = AUDIO_CACHE_DIR / f"{digest}.mp3"
        shot_mp3 = AUDIO_CACHE_DIR / f"shot_{shot.shot_id:02d}.mp3"

        if cached_mp3.exists() and cached_mp3.stat().st_size > 0:
            print(f"[02_voice_and_subs] Cache hit for shot {shot.shot_id:02d}: {cached_mp3.name}")
        else:
            print(
                f"[02_voice_and_subs] Synthesizing shot {shot.shot_id:02d} "
                f"({shot.speaker} -> {VOICE_PROFILES[shot.speaker]['voice']})..."
            )
            await _synthesize_tts(shot.narration, shot.speaker, cached_mp3)

        shutil.copy2(cached_mp3, shot_mp3)
        duration = _probe_duration(shot_mp3)
        shot.actual_duration_sec = duration
        print(f"[02_voice_and_subs] shot_{shot.shot_id:02d}.mp3 duration: {duration:.3f}s")

    LATEST_STORYBOARD_PATH.write_text(
        storyboard.model_dump_json(indent=2), encoding="utf-8"
    )
    _write_master_ass(storyboard)
    total_sec = sum(s.actual_duration_sec for s in storyboard.shots)
    print(
        f"[02_voice_and_subs] Updated {LATEST_STORYBOARD_PATH} and wrote {MASTER_ASS_PATH} "
        f"(total duration: {total_sec:.3f}s)."
    )


def main() -> None:
    asyncio.run(generate_voices_and_subs())


if __name__ == "__main__":
    main()
