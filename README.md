# Uncut Society V7 — Cinema-Grade 3D Documentary Engine

A deterministic Python + Remotion + Three.js (`@remotion/three`, `@react-three/fiber`) + FFmpeg 3D documentary engine combining `HeroTradingRoom3D` stylized clay-matte PBR visuals across **7 distinct 3D environments**, warm-toned articulated 3D characters, 100% true 3D `CanvasTexture` screens/headlines/maps, and fact-grounded `en-US-AndrewMultilingualNeural` narration.

## V7 Architecture

- **Fact-Grounded Script Director (`01_script_director.py`)**: Uses Google Search grounding (with structured Gemini/Groq failover) to write 12–14 investigative beats (`v7_<sha256>.json`) rotating across all 7 distinct 3D sets (max 2 appearances each, zero consecutive repeats) and alternating 5 cinema camera moves (`dolly_out`, `lateral_truck`, `orbital_arc`, `crane_drop`, `static_tripod`).
- **Natural Warm 3D Characters (`remotion_studio/src/scenes3d/Character3D.tsx`)**:
  - Natural warm skin tones (`#F1C27D`, `#E0AC69`, `#C68642`, `#8D5524`), sculpted 3D hairlines, temple sideburns, textured hair crowns (`swoop`, `parted`, `slick_back`, `textured_crop`), fixed wide-eyed O-mouth `"shocked"` / `"panicked"` decals, and desynchronized procedural poses (`frantic_typing`, `phone_call`, `coffee_mug`, `gesturing`, `pointing`, `panicked_hands_on_head`, `defending`).
- **7 Distinct Cinema 3D Sets (`remotion_studio/src/scenes3d/`)**:
  1. `DaylightTradingFloor3D.tsx`: Triple-monitor Delta One workstation, 3 independent characters, wall financial news TVs, night skyline windows, filing cabinets, water cooler, and ergonomic chairs.
  2. `SecretBackroomTerminal3D.tsx`: Late-night compliance nook with forged `CLICK OPTIONS` confirmation email screens, tungsten desk lamp, and stacked counterparty folders.
  3. `NewspaperHeadline3D.tsx`: Spotlighted mahogany investigative desk with sliding 3D front-page newspapers (`Le Monde` and `Financial Times`), coffee mug, and case files.
  4. `EuropeNetworkMap3D.tsx`: Extruded 3D Western Europe war-room map (`Paris`, `Frankfurt`, `London`) with animated `TubeGeometry` transaction arcs and climbing `€49,900,000,000` telemetry screen.
  5. `GlobalMarketTicker3D.tsx`: Elevated market command stage with curved red crash bars (`DAX -7.2% // LIQUIDATION LOSS: -$7.2B`), spotlights, and shocked traders.
  6. `ExecutiveBoardroom3D.tsx`: Mahogany-and-glass executive boardroom overlooking the Paris skyline (`EMERGENCY BOARD MEETING // JAN 20, 2008`).
  7. `FederalCourtroom3D.tsx`: Wood-paneled Parisian criminal courtroom with raised judge's bench, gavel, brass microphones, case files, and court dossier display.
- **Studio-Mastered Narration (`02_voice_and_subs.py` + `05_ffmpeg_master.py`)**:
  - Normalizes both `$` and `€` amounts, synthesizes continuous `voice_full.mp3` via `en-US-AndrewMultilingualNeural`, aligns `WordBoundary` events to exact frames, burns broadcast `.ass` captions, applies studio vocal EQ/compression + sidechain ducking + SFX, and outputs `final_v7_3d.mp4`.

## Running V7

```bash
python setup_assets.py
python 01_script_director.py --topic "How Jérôme Kerviel Lost $7.2 Billion at Société Générale"
python 02_voice_and_subs.py
python 04_render_remotion.py
python 05_ffmpeg_master.py
python cleanup_cache.py
```
