"""Prune orphaned files in cache/media/ and cache/audio/ not referenced by latest_storyboard.json."""

from importlib import import_module
from pathlib import Path

from config import AUDIO_CACHE_DIR, BASE_DIR, LATEST_STORYBOARD_PATH, MEDIA_CACHE_DIR
from schema import Storyboard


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
        mp = getattr(shot, "media_path", "")
        if isinstance(mp, str) and mp.strip():
            keep_media.add((BASE_DIR / mp).resolve())

    voice_mod = import_module("02_voice_and_subs")
    _, full_paragraph = voice_mod.build_continuous_paragraph(storyboard)
    voice_hash = voice_mod.compute_voice_cache_hash(full_paragraph)
    prefix = voice_mod.VOICE_CACHE_PREFIX

    keep_audio: set[Path] = {
        (AUDIO_CACHE_DIR / "voice_full.mp3").resolve(),
        (AUDIO_CACHE_DIR / "master.ass").resolve(),
        (AUDIO_CACHE_DIR / f"{prefix}{voice_hash}.mp3").resolve(),
        (AUDIO_CACHE_DIR / f"{prefix}{voice_hash}.json").resolve(),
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
