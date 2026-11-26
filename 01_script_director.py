"""Stage 1 (V6): Generate a tight 38-42s spoken documentary script across 5 distinct 3D sets."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

SYSTEM_PROMPT = """You are writing a high-CPM financial crime documentary short ("How One Rogue Trader Lost $7.2 Billion With a Fake Password") rendered inside 5 distinct, richly lit 3D documentary environments with articulated 3D cartoon characters.

Output ONLY valid JSON matching the V6 Storyboard schema with these strict rules:
1. Beat count: Generate 10 to 12 camera beats (total script ~85-100 words, ~38-42 seconds spoken).
2. Spoken Delivery Style: Write strictly for spoken documentary voiceover—short punchy hooks, natural contractions ("wasn't", "didn't", "he'd", "couldn't"), varied sentence lengths, and strategic pauses (commas, em-dashes). NO stiff academic phrasing. Always set `speaker` to "narrator".
3. 3D Environments (`scene_set`): Choose from:
   - "DaylightTradingFloor3D" (bright sunlit Parisian bank trading floor with windows and desks)
   - "SecretBackroomTerminal3D" (focused late-evening risk-desk corner with dual override monitors & binders)
   - "GlobalMarketTicker3D" (financial command stage with giant 3D curved crash wall & global market bars)
   - "ExecutiveBoardroom3D" (bright mahogany-and-glass executive suite with shocked directors & skyline)
   - "FederalCourtroom3D" (warm wood-paneled courtroom with raised judge's bench, gavel, and defense table)
   Consecutive beats MUST NOT use the same `scene_set`, and ALL 5 distinct sets MUST appear at least once across the 10-12 beats following the story arc cleanly!
4. Character Acting (`character_pose`): Match the beat ("typing", "gesturing", "pointing", "panicked_hands_on_head", "defending").
5. Camera Framing (`camera_preset`): Choose from "establish_wide", "hero_low_angle", "ots_focus", "reaction_closeup", "dramatic_push".
6. `hud_metric`: Short 1-3 word callout only on key beats (e.g. "-$7.2 BILLION", "FAKE OVERRIDE"), else "".
7. `sfx_cue`: Choose from "sub_drop", "whoosh", "pop", "shutter", "keystroke".
8. Set `actual_duration_sec` to 0.0 on all beats.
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
        f"Write a punchy 11-beat, ~40-second (~90 words total) spoken documentary script for:\n"
        f"{topic.strip()}\n\n"
        "Follow a gripping visual progression across all 5 sets: open on the sunlit trading floor, "
        "cut to his secret backroom terminal override, escalate to the global market ticker crash, "
        "cut to the panicked executive boardroom, and land the ironic closing beat in the courtroom."
    )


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
        try:
            print(f"[01_script_director] Calling Gemini ({model_name})...")
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=Storyboard,
                    temperature=0.7,
                ),
            )
            if not response.text:
                raise RuntimeError(f"Gemini ({model_name}) returned an empty response.")
            return Storyboard.model_validate_json(response.text)
        except Exception as exc:
            last_exc = exc
            print(f"[01_script_director] Gemini ({model_name}) error: {exc}")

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
                    f"CRITICAL: The 'shots' array MUST contain 10 to 12 beats (~85-100 words total), "
                    f"never repeat consecutive scene_set values, and include all 5 scene_set values. "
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
                    max_tokens=4500,
                )
                raw_content = completion.choices[0].message.content
                if not raw_content:
                    raise RuntimeError(f"Groq ({model_name}) returned an empty response.")
                return Storyboard.model_validate_json(raw_content)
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
                                f"Validation error:\n{exc}\n\n"
                                "Fix immediately: return 10-12 beats (shot_id 1..N) using all 5 scene_set values with no consecutive duplicate scene_set."
                            ),
                        }
                    )

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached V6 storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"v6_{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] V6 cache hit: {cached_path}")
        storyboard = Storyboard.model_validate_json(cached_path.read_text(encoding="utf-8"))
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
    word_count = sum(len(s.narration.split()) for s in storyboard.shots)
    print(
        f"[01_script_director] Saved V6 storyboard ({len(storyboard.shots)} beats, {word_count} words) "
        f"to {cached_path} and {LATEST_STORYBOARD_PATH}"
    )
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated V6 10-12 beat 3D documentary storyboard JSON."
    )
    parser.add_argument("--topic", required=True, help="Documentary topic prompt.")
    args = parser.parse_args()
    run_director(args.topic)


if __name__ == "__main__":
    main()
