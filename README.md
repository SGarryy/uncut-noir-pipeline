# Uncut Society V3 — Broadcast 3D & Continuous Narration Documentary Engine

A deterministic, locally cached Python + Remotion (Three.js WebGL) + FFmpeg documentary pipeline that transforms any `--topic` prompt into a broadcast-grade 16:9 (`1920x1080`, `30fps`) documentary (`final_v3.mp4`) with continuous narration, watermark-free high-res visuals, real WebGL 3D scenes, and automatic cache pruning.

## V3 Architecture Highlights

- **Continuous Narration & WordBoundary Sync (`02_voice_and_subs.py`)**: Normalizes acronyms (`ANOM` -> `Anom`, `FBI` -> `F.B.I.`), synthesizes a single uninterrupted `cache/audio/voice_full.mp3` via `edge-tts` (`en-GB-RyanNeural`, `rate="-4%"`, `pitch="-2Hz"`), aligns every beat to exact `WordBoundary` timestamps with zero drift, and writes broadcast subtitles (`Arial`, `40px`, `<= 42` chars/line) to `cache/audio/master.ass`.
- **Watermark-Free Media Waterfall (`03_media_resolver.py` + `cleanup_cache.py`)**:
  - Zero `yt-dlp` scraping (no watermarks or pre-burned captions).
  - Clean `>=1920px` landscape B-roll via Pexels Video API (`PEXELS_API_KEY`).
  - Sharp `>=1200px` public-domain photos via Wikimedia Commons API.
  - Full-bleed `1920x1080` stylized 3D scenes via NVIDIA NIM `FLUX` (with Pollinations / Gemini fallback + 6% center-crop).
  - Automatic `cleanup_cache.py` pruning of orphaned `cache/media/` and `cache/audio/` files after resolution.
- **Real WebGL 3D & Full-Bleed Motion Templates (`remotion_studio/src/templates/`)**:
  - `Cyber3DPhoneScene.tsx`: `<ThreeCanvas>` WebGL dark metallic smartphone rotating in lit 3D fog with camera dolly and floating spring-animated encrypted chat cards.
  - `Network3DGlobeScene.tsx`: `<ThreeCanvas>` WebGL 3D globe with crimson node beacons, 3D trajectory arcs, and Cold-Ledger telemetry counter.
  - `RealBrollScene.tsx`: Full-bleed `1920x1080` muted `<OffthreadVideo>` with slow cinematic push-in and `hud_badge`.
  - `HighResEvidenceScene.tsx` & `Diorama3DScene.tsx`: Full-bleed `1920x1080` multi-axis Ken Burns camera motion, edge vignette, and crimson forensic scanline/reticle.

## Prerequisites

- **Python** 3.10+
- **Node.js** 20+ & **npm**
- **FFmpeg** & **FFprobe** available on `PATH`

## Setup

1. **Install Python & Node dependencies:**
   ```bash
   pip install -r requirements.txt
   cd remotion_studio && npm install && cd ..
   ```

2. **Configure `.env` in the repository root:**
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GROQ_API_KEY=your_groq_api_key
   NVIDIA_API_KEY=your_nvidia_api_key
   PEXELS_API_KEY=optional_pexels_api_key
   ```

3. **Generate static audio/grain assets (only needed once):**
   ```bash
   python setup_assets.py
   ```

## Running the V3 Pipeline

```bash
# 1. Generate & validate 10-14 beat V3 storyboard (cached as v3_<sha256>.json)
python 01_script_director.py --topic "How the FBI secretly ran the cartel's favorite encrypted phone app ANOM"

# 2. Synthesize continuous voice_full.mp3 + WordBoundary alignment + broadcast master.ass
python 02_voice_and_subs.py

# 3. Resolve watermark-free >=1200px / 1080p media & prune orphaned cache
python 03_media_resolver.py

# 4. Stage assets into remotion_studio/public/assets/ and render visual_raw.mp4
python 04_render_remotion.py

# 5. Master final_v3.mp4 (12% film grain, vignette, burned master.ass, ducked drone & SFX)
python 05_ffmpeg_master.py
```
