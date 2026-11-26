# PRD: Uncut Noir Documentary Pipeline (V1 — 30-Second 16:9 MVP)

## 1. System Goal & Architecture Philosophy
Build a deterministic, 100% free, locally cached Python + Remotion + FFmpeg video generation pipeline that outputs a 30-second 16:9 (1920x1080, 30fps) dark archival & stylized-human true-crime/historical documentary ("Cold Ledger x Ziro History" fusion).

- Zero-Agent Determinism: LLMs NEVER generate raw animation coordinates, CSS rules, or Blender geometry. LLMs ONLY act as a screenwriter/director outputting storyboard.json, strictly validated via Pydantic.
- Anti-Slideshow Rule (3-Layer Z-Depth Parallax): Every visual template MUST render at least 3 independent Z-depth layers moving at distinct speeds (Background 1.02x scale, Midground Subject 1.08x scale + subtle 3D perspective tilt, Foreground Dust/Grain 1.15x scale) using cubic-bezier ease-out curves (Easing.bezier(0.16, 1, 0.3, 1)) — NEVER linear interpolation.
- Hash-Based Caching: Every generated artifact (script JSON, shot audio, raw image, transparent cutout PNG, rendered video) MUST be cached on disk using SHA-256 hashes of its inputs. Rerunning any pipeline script MUST skip already-cached files.

## 2. Exact Directory Structure
    uncut_pipeline/
    ├── PRD.md
    ├── requirements.txt              # pydantic, google-genai, groq, edge-tts, requests, rembg, onnxruntime, pillow
    ├── config.py                     # Env vars (GEMINI_API_KEY, GROQ_API_KEY, NVIDIA_API_KEY), 1920x1080, 30fps
    ├── schema.py                     # Pydantic models enforcing strict JSON storyboard contract
    ├── setup_assets.py               # Generates valid placeholder audio drone, SFX, and film grain MP4 via FFmpeg
    ├── 01_script_director.py         # Gemini 2.5 Flash -> Groq Llama-3.3-70B failover -> caches storyboard.json
    ├── 02_voice_and_subs.py          # edge-tts -> generates shot_XX.mp3 + exact durations + master.ass subtitles
    ├── 03_visual_factory.py          # FLUX/ImageFX free API -> caches raw PNG -> local rembg transparent cutout PNG
    ├── 04_render_remotion.py         # Copies assets to public/ and runs npx remotion render with --props
    ├── 05_ffmpeg_master.py           # Composites film grain, vignette, burned .ass subs, sidechain-ducked drone & SFX
    ├── remotion_studio/              # TypeScript + React Remotion project
    │   └── src/
    │       ├── index.ts
    │       ├── Root.tsx
    │       ├── MainComposition.tsx
    │       └── templates/
    │           ├── HumanCutoutScene.tsx      # Blurred dark archival BG + stylized human PNG + rim shadow + 3-layer parallax
    │           ├── ArchivalHighlightScene.tsx # Dark textured desk + newspaper/case file + animated crimson/amber highlighter
    │           ├── MapRouteScene.tsx          # Dark desaturated map + animated SVG glowing red trajectory + pulsing pin
    │           └── CaseQuoteScene.tsx         # Typewriter FBI/court transcript excerpt over dark slate + subtle camera drift
    ├── cache/
    │   ├── scripts/
    │   ├── audio/
    │   ├── images/
    │   └── raw_video/
    └── assets/                       # Static reusable moat (populated by setup_assets.py, replaceable with real WAVs)
        ├── drones/tension_bed.mp3
        ├── sfx/                      # sub_drop.wav, whoosh.wav, paper_rustle.wav, glitch.wav
        └── overlays/film_grain.mp4

## 3. Strict Data Contract (schema.py & storyboard.json)
01_script_director.py MUST validate LLM JSON output against this exact Pydantic schema:

    {
      "project_title": "string",
      "shots": [
        {
          "shot_id": 1,
          "template": "HumanCutoutScene | ArchivalHighlightScene | MapRouteScene | CaseQuoteScene",
          "speaker": "narrator | character_a",
          "narration": "string (10-16 words; punchy documentary tone or micro-dialogue line)",
          "visual_prompt": "string (scene or character description; script appends locked style suffix)",
          "highlight_phrase": "string (exact 2-5 words from narration/document to highlight in crimson/amber)",
          "map_from": "string (city name, used only if MapRouteScene, else empty string)",
          "map_to": "string (city name, used only if MapRouteScene, else empty string)",
          "camera_motion": "push_in | pull_out | tilt_left | drift_right",
          "sfx_cue": "sub_drop | whoosh | paper_rustle | glitch",
          "actual_duration_sec": 0.0,
          "image_path": ""
        }
      ]
    }

## 4. Hard Validation Rules in schema.py
1. Total shots for V1 MVP = 7 shots (~4.0 to 4.5 seconds each = ~30 seconds total).
2. shots[i].template MUST NOT equal shots[i-1].template (prevents repetitive visual fatigue).
3. 02_voice_and_subs.py measures the exact .mp3 duration of each shot via ffprobe and writes "actual_duration_sec" back into storyboard.json so Remotion frame counts lock 1:1 to spoken audio with zero drift.

## 5. Visual & Audio Locking Specifications
1. Locked Image Style Suffixes (Appended in 03_visual_factory.py):
   - For HumanCutoutScene: ", dark noir graphic novel character portrait, semi-realistic stylized human, sharp dramatic shadows, moody amber and slate rim lighting, waist-up shot, isolated on solid dark background #0B0E14, zero text, high contrast" -> followed immediately by local rembg.remove() to save shot_XX_cutout.png.
   - For ArchivalHighlightScene / MapRouteScene: ", aged forensic case file document and crime scene map aesthetic, dark desaturated slate tones, moody overhead desk spotlight, high detail, zero gibberish text".
2. Voice Mapping (02_voice_and_subs.py via edge-tts):
   - narrator: en-GB-RyanNeural (rate="-5%", pitch="-3Hz")
   - character_a: en-US-ChristopherNeural (rate="+2%", pitch="+0Hz")
   - Generate a unified cache/audio/master.ass subtitle file synced to cumulative shot start times (Arial Bold / Inter Bold, 54px, #F8FAFC text, #0B0E14 3px outline + shadow, positioned bottom-center MarginV=75).
3. Remotion Motion Physics (remotion_studio/src/templates/):
   - Total composition duration in Root.tsx MUST dynamically sum Math.ceil(shot.actual_duration_sec * 30) across all shots from inputProps.
   - All transitions use Easing.bezier(0.16, 1, 0.3, 1) (fast snap-in, slow cinematic drift).
   - HumanCutoutScene.tsx: Blurred dark environment background (scale: 1.0 -> 1.04), subtle animated dust particles (opacity: 0.25), and transparent human PNG (scale: 1.02 -> 1.10, rotateY: -2deg -> 2deg, CSS drop-shadow rim glow).
   - ArchivalHighlightScene.tsx: Dark slate desk (#0B0E14), tilted document/photo card (rotateZ: -1.5deg), and an animated semi-transparent crimson/amber highlighter bar (rgba(220, 38, 38, 0.45)) wiping left-to-right over highlight_phrase.
   - MapRouteScene.tsx: Dark stylized terrain/grid map with animated SVG dashed crimson path drawing from map_from to map_to + pulsing radar target ring.
   - CaseQuoteScene.tsx: Official redacted dossier header + word-by-word reveal of narration with highlight_phrase accented in #EF4444.
4. FFmpeg Audio & Film Mastering (05_ffmpeg_master.py):
   - Concatenate per-shot .mp3 files into cache/audio/voice_full.mp3.
   - Mix assets/drones/tension_bed.mp3 at -22dB using FFmpeg sidechaincompress keyed to voice_full.mp3 so music ducks automatically during speech and swells in pauses.
   - Overlay each shot's sfx_cue at its exact cumulative start millisecond (adelay).
   - Composite assets/overlays/film_grain.mp4 (blend=all_mode=overlay:all_opacity=0.14), apply vignette=PI/4, and burn master.ass into final_30s.mp4 (libx264 -crf 18 -pix_fmt yuv420p).