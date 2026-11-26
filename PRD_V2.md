# PRD V2: Autonomous Hybrid Documentary Pipeline (`Uncut Society` Engine)

## 1. Core Objective
Given ONLY a `--topic` string, autonomously research, write, voice, fetch real primary-source footage/photos, generate full-frame 3D stylized dioramas, render kinetic UI/HUD scenes, and master a 35–45 second 1080p 30fps documentary benchmark (`final_v2.mp4`) with zero manual media gathering.

## 2. Visual & Pacing Formula (`Cold Ledger` × `Fern` × `Ziro History`)
1. **Fast Documentary Pacing:** 14 to 16 visual beats per ~40s video (**2.2s–3.0s per cut**). Never hold a single static image for 6–7 seconds.
2. **Literal Visual-to-Noun Locking:** Whenever narration mentions a real object, agency, place, or event (e.g., `"black smartphone"`, `"FBI press conference"`, `"seized cash"`), the visual MUST show that exact real clip/photo or an animated UI recreation—never a random generic face.
3. **Zero Empty Black Voids & Zero 2D Anime Cutouts:** Every single frame is full-bleed 1920x1080. Drop `rembg` 2D cutouts entirely.
4. **No Redundant Text Cards:** Never repeat the spoken narration verbatim inside a static box while subtitles already display it at the bottom.

## 3. V2 Storyboard JSON Schema (`schema.py`)
```json
{
  "topic": "string",
  "title": "string",
  "style_angle": "string",
  "shots": [
    {
      "shot_id": 1,
      "speaker": "narrator | character_a",
      "narration": "string (1 short punchy sentence, 8-14 words)",
      "template": "RealClipScene | EvidenceFocusScene | EncryptedChatScene | LedgerTrailScene | Diorama3DScene",
      "subject_noun": "string (exact physical subject on screen)",
      "yt_search_query": "string (targeted query for real B-roll/news/agency footage)",
      "photo_search_query": "string (targeted query for Wikimedia Commons real evidence photo)",
      "diorama_prompt": "string (full-frame stylized 3D Blender Cycles diorama prompt, NO 2D anime)",
      "hud_badge": "string (short 2-4 word forensic tag, e.g. 'EXHIBIT A // ANOM DEVICE')",
      "chat_messages": [
        {"sender": "CARTEL_BOSS", "text": "Is this line clean?", "incoming": true},
        {"sender": "DISTRIBUTOR", "text": "100% untraceable.", "incoming": false}
      ],
      "ledger_data": {
        "from_label": "CARTEL NETWORK",
        "to_label": "FBI SERVER // OPERATION TROJAN SHIELD",
        "metric_label": "MESSAGES INTERCEPTED",
        "metric_value": "27,000,000+"
      },
      "sfx_cue": "sub_drop | whoosh | pop | shutter",
      "media_path": "string (populated by 03_media_resolver.py)",
      "media_type": "video | image | none",
      "actual_duration_sec": 2.6
    }
  ]
}
```
* **Validation Rules (`@model_validator`):**
  * `12 <= len(shots) <= 18` (targets 14–16 fast cuts).
  * `shots[i].template != shots[i-1].template` (no two consecutive shots use the same template).

## 4. Autonomous Media Resolution Waterfall (`03_media_resolver.py`)
For each shot (cached by SHA-256 hash in `cache/media/`):
- **If `template == "RealClipScene"`:**
  1. Run `yt-dlp` (`ytsearch5:<yt_search_query>`) filtering `duration < 900`, download a 6-second slice (`--download-sections "*00:15-00:21"`) at `<=1080p` MP4.
  2. If `yt-dlp` fails/empty and `PEXELS_API_KEY` is set, fetch a dark HD landscape MP4 from `https://api.pexels.com/videos/search`.
  3. If both fail, fallback cleanly to a full-frame `Diorama3DScene` image via NVIDIA FLUX (cropped `1.06x` to strip any bottom-right watermark).
- **If `template == "EvidenceFocusScene"`:**
  1. Query Wikimedia Commons API (`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=<photo_search_query>&gsrnamespace=6&prop=imageinfo&iiprop=url&format=json`) for a real public-domain photo.
  2. Fallback to Pexels photo search or NVIDIA FLUX full-frame 3D forensic photo.
- **If `template == "Diorama3DScene"`:**
  - Generate full-bleed 1920x1080 image via NVIDIA NIM FLUX (`flux.1-schnell` / `flux.1-dev`) with locked suffix: `", stylized 3D minimalist faceless figures, matte clay PBR shaders, Fern and Cold Ledger 3D documentary aesthetic, moody volumetric rim lighting, detailed 3D environment filling entire 16:9 frame, Blender Cycles render, no text, no watermarks"` (with Pollinations fallback + automatic 6% center-crop so zero watermarks appear).
- **If `template in ["EncryptedChatScene", "LedgerTrailScene"]`:**
  - Generate a dark atmospheric 3D background plate (`Diorama3DScene` style) so Remotion renders the animated smartphone chat UI or money-trail HUD over a rich 3D environment instead of an empty black screen.

## 5. Remotion V2 Templates (`remotion_studio/src/templates/`)
1. **`RealClipScene.tsx`**: Full-bleed muted `<OffthreadVideo>` with subtle dark thriller contrast grading, smooth `1.0 -> 1.05` `Easing.bezier(0.16, 1, 0.3, 1)` push-in, and a crisp top-left `hud_badge` (`EXHIBIT // ...`).
2. **`EvidenceFocusScene.tsx`**: Blurred dark forensic desk background + sharp framed real evidence photo tilted slightly with an animated glowing crimson target reticle/bracket zooming onto the subject + `hud_badge`.
3. **`EncryptedChatScene.tsx`**: Dark 3D background + sleek 3D-tilted smartphone bezel (`perspective(1100px) rotateY(-6deg)`) rendering `chat_messages` popping in sequentially with spring physics (`Ziro History` pacing).
4. **`LedgerTrailScene.tsx`**: Dark 3D topographic/server background + animated SVG glowing red trajectory arc connecting `from_label` to `to_label` with a rapidly counting-up `metric_value` (`Cold Ledger` style).
5. **`Diorama3DScene.tsx`**: Full-bleed 3D Blender-style scene with 3D perspective camera push + subtle handheld sinusoidal micro-drift (`Math.sin(frame / 18) * 4px`).