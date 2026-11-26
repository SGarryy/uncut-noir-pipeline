"""Prune orphaned files in cache/media/ and cache/audio/ not referenced by latest_storyboard.json."""

import hashlib
import json
import re
from pathlib import Path

from config import AUDIO_CACHE_DIR, BASE_DIR, LATEST_STORYBOARD_PATH, MEDIA_CACHE_DIR
from schema import Storyboard

VOICE_NAME = "en-GB-RyanNeural"
VOICE_RATE = "-4%"
VOICE_PITCH = "-2Hz"


def _normalize_for_tts(text: str) -> str:
    cleaned = text.strip()
    for pat, rep in (
        (re.compile(r"\bANOM\b"), "Anom"),
        (re.compile(r"\bFBI\b"), "F.B.I."),
        (re.compile(r"\bDEA\b"), "D.E.A."),
        (re.compile(r"\bAFP\b"), "A.F.P."),
    ):
        cleaned = pat.sub(rep, cleaned)
    if cleaned and cleaned[-1] not in ".!?":
        cleaned += "."
    return cleaned


def prune_orphaned_cache() -> tuple[int, int]:
    """Delete unreferenced files in cache/media/ and cache/audio/."""
    if not LATEST_STORYBOARD_PATH.exists():
        print("[cleanup_cache] No latest_storyboard.json found; skipping cleanup.")
        return 0, 0

    storyboard = Storyboard.model_validate_json(
        LATEST_STORYBOARD_PATH.read_text(encoding="utf-8")
    )

    keep_media: set[Path] = set()
    for shot in storyboard.shots:
        if shot.media_path.strip():
            keep_media.add((BASE_DIR / shot.media_path).resolve())

    full_paragraph = " ".join(_normalize_for_tts(s.narration) for s in storyboard.shots)
    voice_hash = hashlib.sha256(
        f"{VOICE_NAME}|{VOICE_RATE}|{VOICE_PITCH}|{full_paragraph}".encode("utf-8")
    ).hexdigest()

    keep_audio: set[Path] = {
        (AUDIO_CACHE_DIR / "voice_full.mp3").resolve(),
        (AUDIO_CACHE_DIR / "master.ass").resolve(),
        (AUDIO_CACHE_DIR / f"v3_{voice_hash}.mp3").resolve(),
        (AUDIO_CACHE_DIR / f"v3_{voice_hash}.json").resolve(),
    }

    removed_media = 0
    if MEDIA_CACHE_DIR.exists():
        for item in MEDIA_CACHE_DIR.iterdir():
            if item.is_file() and item.resolve() not in keep_media:
                item.unlink()
                removed_media += 1

    removed_audio = 0
    if AUDIO_CACHE_DIR.exists():
        for item in AUDIO_CACHE_DIR.iterdir():
            if item.is_file() and item.resolve() not in keep_audio:
                item.unlink()
                removed_audio += 1

    print(
        f"[cleanup_cache] Pruned {removed_media} orphaned media file(s) and "
        f"{removed_audio} orphaned audio file(s)."
    )
    return removed_media, removed_audio


if __name__ == "__main__":
    prune_orphaned_cache()
