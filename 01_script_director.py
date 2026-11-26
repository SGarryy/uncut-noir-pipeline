"""Stage 1: Generate and cache a validated 7-shot documentary storyboard JSON."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

SYSTEM_PROMPT = """You are a documentary screenwriter and visual director for a dark archival & stylized-human true-crime/historical 30-second video ("Cold Ledger x Ziro History" fusion).

Output ONLY valid JSON matching the Storyboard schema with these strict rules:
1. Exactly 7 shots (shot_id 1 through 7).
2. Consecutive shots MUST NOT use the same template (shots[i].template != shots[i-1].template).
3. Allowed templates: "HumanCutoutScene", "ArchivalHighlightScene", "MapRouteScene", "CaseQuoteScene".
4. Allowed speakers: "narrator" (main documentary voice) or "character_a" (short gritty quote / intercepted line).
5. Each narration must be 10-16 words in a punchy, tense documentary tone.
6. highlight_phrase must be an exact 2-5 word phrase from narration or document text to highlight.
7. map_from and map_to must contain city names ONLY when template is "MapRouteScene", otherwise empty string "".
8. Allowed camera_motion: "push_in", "pull_out", "tilt_left", "drift_right".
9. Allowed sfx_cue: "sub_drop", "whoosh", "paper_rustle", "glitch".
10. Set actual_duration_sec to 0.0 and image_path to "".
"""


def _topic_hash(topic: str) -> str:
    return hashlib.sha256(topic.strip().encode("utf-8")).hexdigest()


def _build_user_prompt(topic: str) -> str:
    return (
        f"Create a gripping 7-shot, ~30-second documentary storyboard about:\n"
        f"{topic.strip()}\n\n"
        "Ensure high narrative momentum from hook to twist to payoff, and strictly "
        "alternate templates so no two consecutive shots share the same template."
    )


GEMINI_MODELS = (
    "gemini-2.5-flash",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
)
GROQ_MODELS = (
    "llama-3.3-70b-versatile",
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
)


def _generate_with_gemini(prompt: str) -> Storyboard:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    client = genai.Client(api_key=GEMINI_API_KEY)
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
        try:
            print(f"[01_script_director] Calling Groq ({model_name})...")
            completion = client.chat.completions.create(
                model=model_name,
                messages=[
                    {
                        "role": "system",
                        "content": (
                            f"{SYSTEM_PROMPT}\n\n"
                            f"Strictly conform to this JSON Schema:\n{schema_json}"
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.7,
            )
            raw_content = completion.choices[0].message.content
            if not raw_content:
                raise RuntimeError(f"Groq ({model_name}) returned an empty response.")
            return Storyboard.model_validate_json(raw_content)
        except Exception as exc:
            last_exc = exc
            print(f"[01_script_director] Groq ({model_name}) error: {exc}")

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] Cache hit: {cached_path}")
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
    print(f"[01_script_director] Saved storyboard to {cached_path} and {LATEST_STORYBOARD_PATH}")
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated 7-shot documentary storyboard JSON."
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
