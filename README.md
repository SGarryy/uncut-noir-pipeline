# Uncut Society V5 — High-CPM Financial Fraud 3D Documentary Prototype

A deterministic Python + Remotion + Three.js (`@remotion/three`) + FFmpeg 3D documentary engine modeled on `mromidev/claude-animated-shorts`, with studio-mastered `en-US-AndrewMultilingualNeural` narration and zero external image scraping.

## V5 Architecture

- **Spoken Documentary Script Director (`01_script_director.py`)**: Writes 10–12 fast 3.0–3.5s camera beats (~85–100 words total) with natural contractions and strategic pauses (`v5_<sha256>.json`).
- **Studio-Grade Continuous Narration (`02_voice_and_subs.py` + `05_ffmpeg_master.py`)**:
  - Normalizes currency/decimals/acronyms (`$7.2 billion` -> `seven point two billion dollars`) and synthesizes a single `cache/audio/voice_full.mp3` via `en-US-AndrewMultilingualNeural` (`rate="-3%"`, `pitch="-2Hz"`).
  - Maps `WordBoundary` events to exact camera beats (`sum(actual_duration_sec) == total_audio_duration`) and generates broadcast `.ass` subtitles (`Arial`, `38px`, `MarginV=48`).
  - `05_ffmpeg_master.py` applies broadcast vocal EQ & compression (`highpass=f=80,equalizer=f=220:t=q:w=1.2:g=2.5,equalizer=f=3500:t=q:w=1.5:g=2.0,acompressor=threshold=-18dB:ratio=2.5:attack=15:release=120`) before mixing with the sidechain-ducked bed and timed SFX into `final_v5_test.mp4`.
- **Real 3D Trading Floor & Server Room (`TradingFloor3DWorld.tsx`)**:
  - Full Three.js widescreen world (`1920x1080`, `30fps`): reflective slate floor, window wall with glowing night skyline, multi-desk terminal clusters, animated market/override/margin-call monitors, blinking server racks, giant red `-$7.20 BILLION` wall board, 3-point + alarm lighting, `<fogExp2>`, and an expressive 2.5D stylized trader character (`traderSprite.ts`) reacting across beats with 5 dynamic camera angles.

## Running V5

```bash
python setup_assets.py
python 01_script_director.py --topic "How One Rogue Trader Lost $7.2 Billion With a Fake Password"
python 02_voice_and_subs.py
python 04_render_remotion.py
python 05_ffmpeg_master.py
python cleanup_cache.py
```
