# Uncut Society V6 — Articulated 3D Characters & Multi-Set Documentary Engine

A deterministic Python + Remotion + Three.js (`@remotion/three`) + FFmpeg 3D documentary engine modeled on `thuann-vn/claude-3d-animated-shorts`, featuring true articulated 3D cartoon characters and 5 distinct, richly lit 3D sets paired with studio-mastered `en-US-AndrewMultilingualNeural` narration.

## V6 Architecture

- **Spoken Documentary Script Director (`01_script_director.py`)**: Writes 10–12 fast documentary beats (`v6_<sha256>.json`) rotating across all 5 distinct 3D environments without consecutive set repeats.
- **Articulated 3D Character Rig (`remotion_studio/src/scenes3d/Character3D.tsx`)**:
  - Full Three.js 3D hierarchy: rounded head + sculpted 3D hair + `#2a1612` ink hulls + spherical `CanvasTexture` expression decals (`neutral`, `focused`, `shocked`, `panicked`, `serious`), pear torso with suit/tie/judge robes, and articulated shoulder/elbow/mitten arms & legs driven deterministically by `frame` across 5 poses (`typing`, `gesturing`, `pointing`, `panicked_hands_on_head`, `defending`).
- **5 Distinct, Well-Lit 3D Sets (`remotion_studio/src/scenes3d/`)**:
  1. `DaylightTradingFloor3D.tsx`: Bright sunlit oak trading floor, panoramic Paris skyline, desks, dual monitors, and colleague traders.
  2. `SecretBackroomTerminal3D.tsx`: Slate-blue risk-control nook with glowing `ADMIN OVERRIDE // BYPASS GRANTED` screens, warm desk lamp, binders, and server rack.
  3. `GlobalMarketTicker3D.tsx`: Broadcast exchange stage with curved LED crash wall (`-$7.2B`) and animated 3D plunging bar columns.
  4. `ExecutiveBoardroom3D.tsx`: High-floor mahogany-and-glass conference room with skyline windows, `EXPOSURE: $73B` screen, and shocked executives.
  5. `FederalCourtroom3D.tsx`: Honey-oak paneled courtroom with raised judge's bench, gavel, brass court seal, defense table, and robed judge.
- **Studio-Grade Continuous Narration (`02_voice_and_subs.py` + `05_ffmpeg_master.py`)**:
  - Synthesizes continuous `voice_full.mp3` via `en-US-AndrewMultilingualNeural`, aligns `WordBoundary` timestamps cleanly to beat frames (`computeBeatDurationsInFrames`), burns broadcast `.ass` subtitles, applies studio vocal EQ/compression + sidechain ducking + timed SFX, and masters `final_v6_3d.mp4`.

## Running V6

```bash
python setup_assets.py
python 01_script_director.py --topic "How One Rogue Trader Lost $7.2 Billion With a Fake Password"
python 02_voice_and_subs.py
python 04_render_remotion.py
python 05_ffmpeg_master.py
python cleanup_cache.py
```
