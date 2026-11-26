"""Stage 1 (V4): Generate and cache a fast-cut 18-20 beat grounded documentary storyboard."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

LOCKED_STYLE_BIBLE = (
    "dark moody 3D stylized documentary still, cinematic volumetric rim lighting, "
    "deep shadows, teal and crimson accent glow, Unreal Engine 5 and Blender Cycles "
    "render quality, sharp focus, 16:9 widescreen, no text, no watermarks"
)

SYSTEM_PROMPT = f"""You are the showrunner for an "After Hour Theories x Cold Ledger" cinematic documentary engine.

Output ONLY valid JSON matching the V4 Storyboard schema with these strict rules:
1. Shot count: Generate 18 to 20 short clause-level visual beats (validation requires 16 to 22 shots) for a ~60-65 second continuous documentary.
2. Clause-level narration: Each shot's `narration` MUST be 6-10 words (~3 seconds spoken) so every cut lands quickly, flowing seamlessly as ONE continuous documentary script. Keep trailing commas where clauses continue, and periods at sentence ends. Always set `speaker` to "narrator".
3. Consecutive template rule: shots[i].template MUST NOT equal shots[i-1].template.
4. Allowed V4 Templates:
   - `CinematicMotionScene`: Hero dramatic atmospheric scene (command rooms, nocturnal safehouses, covert handoffs, Dawn tactical raids).
   - `ForensicPhoneUIScene`: Intercepted encrypted chat messages. MUST populate `chat_messages` with 2-3 realistic short messages (`sender`, `text`, `incoming`, `timestamp`).
   - `LedgerNetworkScene`: Global network routing, volume, or seizure telemetry. MUST populate `ledger_data` (`from_label`, `to_label`, `metric_label`, `metric_value`).
   - `EvidenceSpotlightScene`: Close-up forensic object or classified dossier spotlight (modified handset, microchip, server blade, court warrant).
5. Locked Art Direction: Every single shot MUST include a rich `diorama_prompt` ending with or incorporating this exact style bible:
   "{LOCKED_STYLE_BIBLE}"
6. `hud_badge`: Every shot MUST include a concise 2-4 word forensic tag (e.g., "EXHIBIT A // ANOM").
7. `sfx_cue`: Choose from "sub_drop", "whoosh", "pop", "shutter".
8. Set `media_path` to "", `media_type` to "none", and `actual_duration_sec` to 0.0.
"""

GEMINI_MODELS = (
    "gemini-2.5-flash",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
)
GROQ_MODELS = (
    "llama-3.3-70b-versatile",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
)


def _topic_hash(topic: str) -> str:
    return hashlib.sha256(topic.strip().encode("utf-8")).hexdigest()


def _build_user_prompt(topic: str) -> str:
    return (
        f"Research and write a factual, gripping 19-beat continuous documentary storyboard (~60 seconds) about:\n"
        f"{topic.strip()}\n\n"
        "Break narration into 18-20 tight 6-10 word clauses, alternate between "
        "`CinematicMotionScene`, `ForensicPhoneUIScene`, `LedgerNetworkScene`, and "
        "`EvidenceSpotlightScene`, and enforce the locked dark 3D UE5/Blender Cycles style bible on every diorama_prompt."
    )


def _enforce_style_bible(storyboard: Storyboard) -> Storyboard:
    for shot in storyboard.shots:
        prompt_clean = shot.diorama_prompt.strip().rstrip(".")
        if "Unreal Engine 5" not in prompt_clean:
            shot.diorama_prompt = f"{prompt_clean}, {LOCKED_STYLE_BIBLE}"
    return storyboard


def _generate_with_gemini(prompt: str) -> Storyboard:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    client = genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            timeout=45_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )
    last_exc: Exception | None = None
    for model_name in GEMINI_MODELS:
        # Try with Google Search Grounding first; if tool+schema unsupported, try grounded brief -> JSON
        try:
            print(f"[01_script_director] Calling Gemini ({model_name}) with Google Search Grounding...")
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    tools=[{"google_search": {}}],  # type: ignore[list-item]
                    response_mime_type="application/json",
                    response_schema=Storyboard,
                    temperature=0.7,
                ),
            )
            if not response.text:
                raise RuntimeError(f"Gemini ({model_name}) returned an empty response.")
            return _enforce_style_bible(Storyboard.model_validate_json(response.text))
        except Exception as exc:
            last_exc = exc
            msg = str(exc)
            print(f"[01_script_director] Gemini ({model_name}) grounded+schema error: {msg[:260]}")
            if "INVALID_ARGUMENT" in msg or "400" in msg:
                try:
                    brief_resp = client.models.generate_content(
                        model=model_name,
                        contents=f"Provide concise verified factual bullet points (dates, numbers, agencies, mechanism) for: {prompt}",
                        config=types.GenerateContentConfig(
                            tools=[{"google_search": {}}],  # type: ignore[list-item]
                            temperature=0.3,
                        ),
                    )
                    grounded_prompt = (
                        f"{prompt}\n\nVerified facts:\n{brief_resp.text or ''}"
                    )
                    json_resp = client.models.generate_content(
                        model=model_name,
                        contents=grounded_prompt,
                        config=types.GenerateContentConfig(
                            system_instruction=SYSTEM_PROMPT,
                            response_mime_type="application/json",
                            response_schema=Storyboard,
                            temperature=0.7,
                        ),
                    )
                    if json_resp.text:
                        return _enforce_style_bible(Storyboard.model_validate_json(json_resp.text))
                except Exception as inner_exc:
                    last_exc = inner_exc
                    print(f"[01_script_director] Gemini ({model_name}) 2-step fallback error: {inner_exc}")

    raise RuntimeError(f"All Gemini models failed: {last_exc}")


def _generate_with_groq(prompt: str) -> Storyboard:
    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is not configured.")

    schema_json = json.dumps(Storyboard.model_json_schema(), indent=2)
    client = Groq(api_key=GROQ_API_KEY)
    last_exc: Exception | None = None
    for model_name in GROQ_MODELS:
        messages = [
            {
                "role": "system",
                "content": (
                    f"{SYSTEM_PROMPT}\n\n"
                    f"CRITICAL: The 'shots' array MUST contain 18 to 20 objects (shot_id 1..18/19/20), "
                    f"each narration 6-10 words. Every ForensicPhoneUIScene MUST have non-empty chat_messages, "
                    f"and every LedgerNetworkScene MUST have non-null ledger_data. "
                    f"Strictly conform to this JSON Schema:\n{schema_json}"
                ),
            },
            {"role": "user", "content": prompt},
        ]
        for attempt in range(1, 3):
            try:
                print(f"[01_script_director] Calling Groq ({model_name}, attempt {attempt}/2)...")
                completion = client.chat.completions.create(
                    model=model_name,
                    messages=messages,
                    response_format={"type": "json_object"},
                    temperature=0.65,
                    max_tokens=8000,
                )
                raw_content = completion.choices[0].message.content
                if not raw_content:
                    raise RuntimeError(f"Groq ({model_name}) returned an empty response.")
                return _enforce_style_bible(Storyboard.model_validate_json(raw_content))
            except Exception as exc:
                last_exc = exc
                print(f"[01_script_director] Groq ({model_name}) error: {exc}")
                err_str = str(exc)
                if "model_not_found" in err_str or "404" in err_str:
                    break
                if attempt < 2:
                    messages.append(
                        {
                            "role": "user",
                            "content": (
                                f"Your previous JSON failed Pydantic validation:\n{exc}\n\n"
                                "Fix this immediately: output a single JSON object with 18 shots "
                                "(shot_id 1..18), 6-10 words per narration, alternating templates, "
                                "non-empty chat_messages on ForensicPhoneUIScene, and non-null ledger_data on LedgerNetworkScene."
                            ),
                        }
                    )

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached V4 storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"v4_{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] V4 cache hit: {cached_path}")
        storyboard = _enforce_style_bible(
            Storyboard.model_validate_json(cached_path.read_text(encoding="utf-8"))
        )
        LATEST_STORYBOARD_PATH.write_text(
            storyboard.model_dump_json(indent=2), encoding="utf-8"
        )
        return cached_path

    prompt = _build_user_prompt(topic)
    try:
        storyboard = _generate_with_gemini(prompt)
    except Exception as exc:
        print(f"[01_script_director] Gemini unavailable ({exc}); failing over to Groq...")
        storyboard = _generate_with_groq(prompt)

    serialized = storyboard.model_dump_json(indent=2)
    cached_path.write_text(serialized, encoding="utf-8")
    LATEST_STORYBOARD_PATH.write_text(serialized, encoding="utf-8")
    print(
        f"[01_script_director] Saved V4 storyboard ({len(storyboard.shots)} shots) "
        f"to {cached_path} and {LATEST_STORYBOARD_PATH}"
    )
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated V4 16-22 beat documentary storyboard JSON."
    )
    parser.add_argument(
        "--topic",
        required=True,
        help="Documentary topic prompt.",
    )
    args = parser.parse_args()
    run_director(args.topic)


if __name__ == "__main__":
    main()
