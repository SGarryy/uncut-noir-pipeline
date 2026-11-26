# Uncut Noir Documentary Pipeline

A deterministic, locally cached Python + Remotion + FFmpeg video generation pipeline that transforms any historical or true-crime documentary topic into a 16:9 (`1920x1080`, `30fps`) dark archival & stylized-human documentary (`final_30s.mp4`).

## Architecture Highlights

- **Zero-Agent Determinism**: LLMs act strictly as a screenwriter/director outputting a Pydantic-validated 7-shot JSON storyboard (`schema.py`), never raw CSS/coordinates.
- **3-Layer Z-Depth Parallax**: Remotion templates (`remotion_studio/src/templates/`) animate background, midground, and foreground dust layers independently using `Easing.bezier(0.16, 1, 0.3, 1)` + subtle sinusoidal camera drift.
- **SHA-256 Caching**: Script JSON, synthesized audio clips, raw visuals, `rembg` cutouts, and blurred backgrounds are all cached on disk by SHA-256 input hashes so reruns skip redundant API/compute calls.
- **Audio-Locked Frame Counts & Mastering**: Exact `ffprobe` MP3 durations lock Remotion `<Series.Sequence>` lengths 1:1 with voiceover and `.ass` subtitles, then FFmpeg composites film grain, vignette, burned subtitles, sidechain-ducked drone music, and timed SFX.

## Prerequisites

- **Python** 3.10+
- **Node.js** 20+ & **npm**
- **FFmpeg** & **FFprobe** available on `PATH`

## Setup

1. **Install Python dependencies & Node packages:**
   ```bash
   pip install -r requirements.txt
   cd remotion_studio && npm install && cd ..
   ```

2. **Configure `.env` in the repository root:**
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GROQ_API_KEY=your_groq_api_key
   NVIDIA_API_KEY=your_nvidia_api_key
   ```
   - `01_script_director.py` tries Gemini (`gemini-2.5-flash` with fallback to active Gemini flash models) and automatically fails over to Groq on errors/429/503.
   - `03_visual_factory.py` tries NVIDIA NIM `FLUX` (`flux.1-schnell` / `flux.1-dev`) and automatically falls back to Pollinations (with rate-limit cooldown pacing) and Gemini image endpoints if NVIDIA NIM is unavailable or times out.

3. **Generate static placeholder audio/grain assets (only needed once):**
   ```bash
   python setup_assets.py
   ```
   Populates `assets/drones/tension_bed.mp3`, `assets/sfx/{sub_drop,whoosh,paper_rustle,glitch}.wav`, and `assets/overlays/film_grain.mp4` if missing. You can swap these with custom WAV/MP3/MP4 files at any time.

## Running the Pipeline on Any Topic

Run stages `01` through `05` in order:

```bash
# 1. Generate & validate 7-shot storyboard JSON (cached by topic SHA-256)
python 01_script_director.py --topic "How the FBI secretly ran the cartel's favorite encrypted phone app ANOM"

# 2. Synthesize edge-tts voiceovers, probe exact durations, and build master.ass
python 02_voice_and_subs.py

# 3. Generate 1920x1080 visuals, rembg RGBA cutouts, and blurred BGs
python 03_visual_factory.py

# 4. Stage assets into remotion_studio/public/assets/ and render visual_raw.mp4
python 04_render_remotion.py

# 5. Composite film grain, vignette, burned .ass subtitles, ducked drone & SFX -> final_30s.mp4
python 05_ffmpeg_master.py
```

### Output Locations

| Artifact | Path |
| --- | --- |
| Active storyboard | `cache/scripts/latest_storyboard.json` |
| Cached topic scripts | `cache/scripts/<sha256>.json` |
| Per-shot voiceovers & subs | `cache/audio/shot_01.mp3` ... `shot_07.mp3`, `cache/audio/master.ass` |
| Concatenated narration | `cache/audio/voice_full.mp3` |
| Cached visuals & cutouts | `cache/images/<sha256>.png`, `*_cutout.png`, `*_bg.png` |
| Raw Remotion render | `cache/raw_video/visual_raw.mp4` |
| Mastered final video | `final_30s.mp4` |
