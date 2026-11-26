# Uncut Society V2 — Autonomous Hybrid Documentary Pipeline

A deterministic, locally cached Python + Remotion + FFmpeg documentary engine that turns any `--topic` prompt into a fast-cut 16:9 (`1920x1080`, `30fps`) hybrid documentary (`final_v2.mp4`) combining real primary-source clips/photos, full-frame 3D Blender-style dioramas, kinetic UI scenes, and broadcast-grade audio mastering—with zero manual media gathering.

## Architecture Highlights

- **Zero-Agent Determinism**: LLMs act strictly as showrunner/director outputting a Pydantic-validated 12–18 beat JSON storyboard (`schema.py`).
- **4-Tier Autonomous Media Waterfall (`03_media_resolver.py`)**:
  1. `yt-dlp` real clip slice fetcher (`ytsearch5`, `duration < 900`, `*00:15-00:21`, 25s timeout) normalized to `1920x1080` `30fps` H.264 MP4.
  2. Wikimedia Commons API real evidence photo fetcher (`User-Agent` compliant).
  3. Pexels Video/Photo API fallback (automatically enabled when `PEXELS_API_KEY` is set).
  4. NVIDIA NIM `FLUX` (`flux.1-schnell` / `flux.1-dev`) with Pollinations and Gemini image fallbacks + 6% center-crop to strip corner watermarks.
- **5 Remotion V2 Templates (`remotion_studio/src/templates/`)**:
  - `RealClipScene.tsx` (`<OffthreadVideo>` + contrast grade + push-in + `hud_badge`)
  - `EvidenceFocusScene.tsx` (blurred dark forensic desk + tilted photo + glowing crimson reticle)
  - `EncryptedChatScene.tsx` (3D-tilted smartphone bezel + spring-animated `chat_messages`)
  - `LedgerTrailScene.tsx` (animated SVG glowing trajectory arc + counting-up `metric_value`)
  - `Diorama3DScene.tsx` (full-bleed 3D scene + perspective camera push + handheld sinusoidal micro-drift)
- **SHA-256 Caching**: Script JSON (`v2_<hash>.json`), per-shot audio (`<hash>.mp3`), and resolved media (`cache/media/<hash>.*`) are cached on disk so reruns skip redundant API/compute calls.

## Prerequisites

- **Python** 3.10+ (`yt-dlp`, `pydantic`, `google-genai`, `groq`, `edge-tts`, `requests`, `pillow`, `python-dotenv`)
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

3. **Generate static placeholder audio/grain assets (only needed once):**
   ```bash
   python setup_assets.py
   ```
   Generates `assets/drones/tension_bed.mp3`, `assets/sfx/{sub_drop,whoosh,pop,shutter,paper_rustle,glitch}.wav`, and `assets/overlays/film_grain.mp4` if missing.

## Running the V2 Pipeline on Any Topic

```bash
# 1. Generate & validate 12-18 beat V2 storyboard (cached as v2_<sha256>.json)
python 01_script_director.py --topic "How the FBI secretly ran the cartel's favorite encrypted phone app ANOM"

# 2. Synthesize edge-tts voiceovers, probe exact durations, and write master.ass
python 02_voice_and_subs.py

# 3. Resolve real clips, Wikimedia evidence photos, and 3D diorama plates
python 03_media_resolver.py

# 4. Stage assets into remotion_studio/public/assets/ and render visual_raw.mp4
python 04_render_remotion.py

# 5. Composite 12% film grain, vignette, burned .ass subs, ducked drone & SFX -> final_v2.mp4
python 05_ffmpeg_master.py
```

### Key Outputs

| Artifact | Path |
| --- | --- |
| Active storyboard | `cache/scripts/latest_storyboard.json` |
| Cached V2 scripts | `cache/scripts/v2_<sha256>.json` |
| Voiceovers & ASS subs | `cache/audio/shot_01.mp3` ... `shot_N.mp3`, `voice_full.mp3`, `master.ass` |
| Resolved media assets | `cache/media/<sha256>.mp4` / `.png` |
| Raw Remotion render | `cache/raw_video/visual_raw.mp4` |
| Mastered V2 video | `final_v2.mp4` |
