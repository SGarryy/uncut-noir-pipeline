"""Stage 2 (V5): Continuous en-US-AndrewMultilingualNeural narration + WordBoundary alignment & ASS subs."""

import asyncio
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

import edge_tts

from config import AUDIO_CACHE_DIR, LATEST_STORYBOARD_PATH, MASTER_ASS_PATH
from schema import Storyboard

VOICE_NAME = "en-US-AndrewMultilingualNeural"
VOICE_RATE = "-3%"
VOICE_PITCH = "-2Hz"
VOICE_CACHE_PREFIX = "v5_"
VOICE_FULL_PATH = AUDIO_CACHE_DIR / "voice_full.mp3"

DIGIT_WORDS = {
    "0": "zero",
    "1": "one",
    "2": "two",
    "3": "three",
    "4": "four",
    "5": "five",
    "6": "six",
    "7": "seven",
    "8": "eight",
    "9": "nine",
}

ACRONYM_MAP: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\bANOM\b"), "Anom"),
    (re.compile(r"\bFBI\b"), "F.B.I."),
    (re.compile(r"\bDEA\b"), "D.E.A."),
    (re.compile(r"\bSEC\b"), "S.E.C."),
    (re.compile(r"\bCEO\b"), "C.E.O."),
    (re.compile(r"\bIT\b"), "I.T."),
]


def _spoken_decimal(match: re.Match[str], unit: str = "dollars") -> str:
    whole, frac, scale = match.group(1), match.group(2), (match.group(3) or "").lower()
    whole_w = DIGIT_WORDS.get(whole, whole)
    frac_w = " ".join(DIGIT_WORDS.get(d, d) for d in frac)
    scale_map = {"b": "billion", "m": "million", "k": "thousand"}
    scale_w = scale_map.get(scale, scale)
    if scale_w:
        return f"{whole_w} point {frac_w} {scale_w} {unit}"
    return f"{whole_w} point {frac_w} {unit}"


def normalize_for_tts(text: str, is_last: bool = False) -> str:
    """Normalize currency (€/$), decimals, and acronyms for natural AndrewMultilingual speech."""
    cleaned = text.strip()
    cleaned = re.sub(
        r"\$(\d+)\.(\d+)\s*(billion|million|thousand|[bmk])?\b",
        lambda m: _spoken_decimal(m, "dollars"),
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"€(\d+)\.(\d+)\s*(billion|million|thousand|[bmk])?\b",
        lambda m: _spoken_decimal(m, "euros"),
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\$(\d+)\s*(billion|million|thousand)\b", r"\1 \2 dollars", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"€(\d+)\s*(billion|million|thousand)\b", r"\1 \2 euros", cleaned, flags=re.IGNORECASE)
    cleaned = cleaned.replace("%", " percent")
    for pattern, replacement in ACRONYM_MAP:
        cleaned = pattern.sub(replacement, cleaned)
    if is_last and cleaned and cleaned[-1] not in ".!?":
        cleaned += "."
    return cleaned


def build_continuous_paragraph(storyboard: Storyboard) -> tuple[list[str], str]:
    total = len(storyboard.shots)
    clauses = [
        normalize_for_tts(shot.narration, is_last=(idx == total - 1))
        for idx, shot in enumerate(storyboard.shots)
    ]
    return clauses, " ".join(clauses)


def compute_voice_cache_hash(full_paragraph: str) -> str:
    return hashlib.sha256(
        f"{VOICE_NAME}|{VOICE_RATE}|{VOICE_PITCH}|{full_paragraph}".encode("utf-8")
    ).hexdigest()


def _alnum_len(text: str) -> int:
    return len(re.sub(r"[^a-z0-9]", "", text.lower()))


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
        raise RuntimeError(f"ffprobe failed on {audio_path}: {result.stderr.strip()}")
    return float(result.stdout.strip())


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


def _wrap_max_42(text: str, max_chars: int = 42) -> list[str]:
    words = text.strip().split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if len(candidate) <= max_chars:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


async def _synthesize_continuous(full_text: str, mp3_out: Path) -> list[dict]:
    communicate = edge_tts.Communicate(
        text=full_text,
        voice=VOICE_NAME,
        rate=VOICE_RATE,
        pitch=VOICE_PITCH,
        boundary="WordBoundary",
    )
    boundaries: list[dict] = []
    with mp3_out.open("wb") as audio_file:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_file.write(chunk["data"])
            elif ctype == "WordBoundary":
                boundaries.append(
                    {
                        "start_sec": chunk["offset"] / 10_000_000.0,
                        "end_sec": (chunk["offset"] + chunk["duration"]) / 10_000_000.0,
                        "text": chunk["text"],
                    }
                )
    return boundaries


def _align_clauses_to_boundaries(
    clauses: list[str],
    boundaries: list[dict],
    total_duration: float,
) -> list[tuple[float, float, list[dict]]]:
    shot_word_groups: list[list[dict]] = []
    ev_idx = 0
    total_events = len(boundaries)

    for sent_idx, clause in enumerate(clauses):
        target_chars = _alnum_len(clause)
        accum_chars = 0
        group: list[dict] = []

        if sent_idx == len(clauses) - 1:
            group = boundaries[ev_idx:]
            ev_idx = total_events
        else:
            while ev_idx < total_events and accum_chars < target_chars:
                ev = boundaries[ev_idx]
                group.append(ev)
                accum_chars += _alnum_len(ev["text"])
                ev_idx += 1

        shot_word_groups.append(group)

    spans: list[tuple[float, float, list[dict]]] = []
    start_cursor = 0.0
    for idx, group in enumerate(shot_word_groups):
        if idx == len(shot_word_groups) - 1:
            end_cursor = total_duration
        else:
            next_group = shot_word_groups[idx + 1]
            if group and next_group:
                end_cursor = (group[-1]["end_sec"] + next_group[0]["start_sec"]) / 2.0
            elif group:
                end_cursor = group[-1]["end_sec"]
            else:
                end_cursor = start_cursor + (total_duration - start_cursor) / max(
                    1, len(shot_word_groups) - idx
                )
        end_cursor = max(start_cursor + 0.1, min(total_duration, end_cursor))
        spans.append((start_cursor, end_cursor, group))
        start_cursor = end_cursor

    return spans


def _write_broadcast_ass(
    storyboard: Storyboard,
    spans: list[tuple[float, float, list[dict]]],
) -> None:
    header = "\n".join(
        [
            "[Script Info]",
            "Title: Uncut Society V5 Broadcast Subtitles",
            "ScriptType: v4.00+",
            "PlayResX: 1920",
            "PlayResY: 1080",
            "WrapStyle: 2",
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
                "Style: Default,Arial,38,&H00FCFAF8,&H000000FF,&H00160D09,"
                "&H70160D09,0,0,0,0,100,100,0,0,1,1.8,1.5,2,90,90,48,1"
            ),
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
    )

    events: list[str] = []
    for shot, (shot_start, shot_end, word_events) in zip(storyboard.shots, spans):
        lines = _wrap_max_42(shot.narration, max_chars=42)
        if not lines:
            continue

        total_line_chars = sum(max(1, _alnum_len(ln)) for ln in lines)
        spoken_start = word_events[0]["start_sec"] if word_events else shot_start
        spoken_end = word_events[-1]["end_sec"] if word_events else shot_end
        spoken_span = max(0.3, spoken_end - spoken_start)

        cursor = spoken_start
        for ln_idx, line in enumerate(lines):
            weight = max(1, _alnum_len(line)) / total_line_chars
            if ln_idx == len(lines) - 1:
                line_end = max(cursor + 0.2, shot_end)
            else:
                line_end = min(shot_end, cursor + spoken_span * weight)
            start_str = _format_ass_time(cursor)
            end_str = _format_ass_time(line_end)
            events.append(
                f"Dialogue: 0,{start_str},{end_str},Default,,0,0,0,,{_escape_ass_text(line)}"
            )
            cursor = line_end

    MASTER_ASS_PATH.write_text(header + "\n" + "\n".join(events) + "\n", encoding="utf-8")


async def generate_continuous_voice_and_subs() -> None:
    """Synthesize continuous voice_full.mp3 via AndrewMultilingual, align beats, and write master.ass."""
    if not LATEST_STORYBOARD_PATH.exists():
        raise FileNotFoundError(
            f"Storyboard not found at {LATEST_STORYBOARD_PATH}. Run 01_script_director.py first."
        )

    AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )

    clauses, full_paragraph = build_continuous_paragraph(storyboard)
    cache_hash = compute_voice_cache_hash(full_paragraph)
    cached_mp3 = AUDIO_CACHE_DIR / f"{VOICE_CACHE_PREFIX}{cache_hash}.mp3"
    cached_meta = AUDIO_CACHE_DIR / f"{VOICE_CACHE_PREFIX}{cache_hash}.json"

    if (
        cached_mp3.exists()
        and cached_mp3.stat().st_size > 0
        and cached_meta.exists()
        and cached_meta.stat().st_size > 0
    ):
        print(f"[02_voice_and_subs] Continuous voice cache hit: {cached_mp3.name}")
        boundaries = json.loads(cached_meta.read_text(encoding="utf-8"))
    else:
        print(
            f"[02_voice_and_subs] Synthesizing continuous V5 narration ({len(storyboard.shots)} beats) "
            f"via {VOICE_NAME}..."
        )
        boundaries = await _synthesize_continuous(full_paragraph, cached_mp3)
        cached_meta.write_text(json.dumps(boundaries, indent=2), encoding="utf-8")

    shutil.copy2(cached_mp3, VOICE_FULL_PATH)
    total_duration = round(_probe_duration(VOICE_FULL_PATH), 3)

    spans = _align_clauses_to_boundaries(clauses, boundaries, total_duration)

    running_sum = 0.0
    for idx, (shot, (start_s, end_s, _)) in enumerate(zip(storyboard.shots, spans)):
        if idx == len(storyboard.shots) - 1:
            dur = round(max(0.2, total_duration - running_sum), 3)
        else:
            dur = round(end_s - start_s, 3)
            running_sum += dur
        shot.actual_duration_sec = dur
        print(
            f"[02_voice_and_subs] Beat {shot.shot_id:02d} ({shot.scene_set} | {shot.camera_move}): "
            f"{start_s:.3f}s -> {end_s:.3f}s ({dur:.3f}s)"
        )

    LATEST_STORYBOARD_PATH.write_text(
        storyboard.model_dump_json(indent=2), encoding="utf-8"
    )
    _write_broadcast_ass(storyboard, spans)
    print(
        f"[02_voice_and_subs] Saved {VOICE_FULL_PATH} ({total_duration:.3f}s), "
        f"updated {LATEST_STORYBOARD_PATH}, and wrote {MASTER_ASS_PATH}."
    )


def main() -> None:
    asyncio.run(generate_continuous_voice_and_subs())


if __name__ == "__main__":
    main()
