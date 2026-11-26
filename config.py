"""Central configuration and environment loading for the Uncut Society V2 pipeline."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "").strip()
NVIDIA_API_KEY: str = os.getenv("NVIDIA_API_KEY", "").strip()
PEXELS_API_KEY: str = os.getenv("PEXELS_API_KEY", "").strip()

WIDTH: int = 1920
HEIGHT: int = 1080
FPS: int = 30

CACHE_DIR = BASE_DIR / "cache"
SCRIPTS_CACHE_DIR = CACHE_DIR / "scripts"
AUDIO_CACHE_DIR = CACHE_DIR / "audio"
IMAGES_CACHE_DIR = CACHE_DIR / "images"
MEDIA_CACHE_DIR = CACHE_DIR / "media"
RAW_VIDEO_CACHE_DIR = CACHE_DIR / "raw_video"

ASSETS_DIR = BASE_DIR / "assets"
DRONES_DIR = ASSETS_DIR / "drones"
SFX_DIR = ASSETS_DIR / "sfx"
OVERLAYS_DIR = ASSETS_DIR / "overlays"

LATEST_STORYBOARD_PATH = SCRIPTS_CACHE_DIR / "latest_storyboard.json"
MASTER_ASS_PATH = AUDIO_CACHE_DIR / "master.ass"
