# Uncut Society V4 — After Hour Theories × Cold Ledger Documentary Engine

A deterministic, locally cached Python + Remotion + FFmpeg documentary pipeline using only `GEMINI_API_KEY`, `GROQ_API_KEY`, and `NVIDIA_API_KEY`—producing ~60s fast-cut (`~3.0s`/beat) 1080p documentaries (`final_v4.mp4`) with continuous voiceover, unified dark 3D UE5/Blender art direction, optional Image-to-Video / 2.5D parallax depth, and glassmorphic forensic HUDs.

## V4 Architecture

- **Grounded Fast-Cut Director (`01_script_director.py`)**: Uses Gemini with Google Search Grounding (`tools=[{"google_search": {}}]`) and Groq failover to produce 16–22 short clause-level visual beats (6–10 words each) locked to a unified dark moody 3D UE5/Blender Cycles style bible (`v4_<sha256>.json`).
- **Continuous Single-Pass Narration (`02_voice_and_subs.py`)**: Normalizes acronyms (`ANOM` -> `Anom`, `FBI` -> `F.B.I.`), synthesizes one uninterrupted `cache/audio/voice_full.mp3` via `edge-tts` (`en-GB-RyanNeural`), aligns every clause via `WordBoundary` timestamps with zero drift, and writes broadcast subtitles (`Arial`, `38px`, `MarginV=48`, `<= 42` chars/line) to `cache/audio/master.ass`.
- **Consistent Visuals + I2V & Cache Pruner (`03_media_resolver.py` + `cleanup_cache.py`)**: Generates `1920x1080` 6%-cropped plates via NVIDIA NIM FLUX (`flux.1-dev` / `flux.1-schnell`) with Pollinations `flux` fallback, attempts bounded 35s Image-to-Video (`CogVideoX`) on `CinematicMotionScene` shots with seamless 2.5D parallax fallback, and prunes orphaned `cache/media/` and `cache/audio/` files automatically.
- **Film-Grade Motion & Glassmorphic Templates (`remotion_studio/src/templates/`)**:
  - `CinematicMotionScene.tsx`: Plays real `.mp4` I2V clips or multi-plane 2.5D parallax camera rig (`Easing.bezier(0.16, 1, 0.3, 1)` + differential bokeh/dust).
  - `ForensicPhoneUIScene.tsx`: Dark glassmorphic smartphone bezel (`backdropFilter: blur(16px)`) with spring-animated `chat_messages`, timestamps, and typing dots.
  - `LedgerNetworkScene.tsx`: Cold-Ledger SVG telemetry grid, crimson/cyan Bezier trajectory arcs, pulsing radar nodes, and `tabular-nums` counter.
  - `EvidenceSpotlightScene.tsx`: Full-bleed dark plate with illuminated inspection spotlight frame, corner brackets, scanline sweep, and `hud_badge`.

## Running the V4 Pipeline

```bash
# 1. Generate & validate 16-22 beat V4 storyboard
python 01_script_director.py --topic "How the FBI secretly ran the cartel's favorite encrypted phone app ANOM"

# 2. Synthesize continuous voice_full.mp3 + WordBoundary alignment + master.ass
python 02_voice_and_subs.py

# 3. Generate 1080p locked-style plates (+ optional I2V) & prune orphaned cache
python 03_media_resolver.py

# 4. Stage assets and render cache/raw_video/visual_raw.mp4
python 04_render_remotion.py

# 5. Master final_v4.mp4 (12% film grain, vignette, burned master.ass, ducked drone & SFX)
python 05_ffmpeg_master.py
```
