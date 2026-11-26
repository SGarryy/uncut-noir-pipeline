"""Stage 1 (V3): Generate and cache a 10-14 beat continuous broadcast documentary storyboard."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

SYSTEM_PROMPT = """You are the showrunner and director for the "Uncut Society" V3 Broadcast 3D Documentary Engine.

Output ONLY valid JSON matching the V3 Storyboard schema with these strict rules:
1. Shot count: Generate 11 to 13 smooth documentary beats (validation requires 10 to 14 shots) for a ~40-45 second continuous narration.
2. Continuous Narration Flow: Write each shot's `narration` as 1 crisp, natural sentence (8-12 words) so that joining all shots forms ONE cohesive, flowing documentary script with zero abrupt gaps. Always set `speaker` to "narrator".
3. Consecutive template rule: shots[i].template MUST NOT equal shots[i-1].template.
4. Allowed V3 Templates & Requirements:
   - `RealBrollScene`: Real-world moody atmospheric B-roll (e.g., police lights at night, server room, city aerial, courthouse). Set `yt_search_query` to a concise 2-4 word clean Pexels stock query (e.g. "police lights night", "server room dark") AND provide a `diorama_prompt` fallback.
   - `HighResEvidenceScene`: Sharp real-world public-domain photograph from Wikimedia Commons. Set `photo_search_query` to a clean encyclopedic noun (e.g. "Google Pixel smartphone", "Federal Bureau of Investigation", "Police handcuffs") AND provide a `diorama_prompt` fallback.
   - `Cyber3DPhoneScene`: Real WebGL 3D metallic smartphone with floating encrypted chat cards. MUST populate `chat_messages` with 2-3 realistic short messages (`sender`, `text`, `incoming`).
   - `Network3DGlobeScene`: Real WebGL 3D dark globe with crimson node beacons, 3D trajectory arcs, and telemetry counter. MUST populate `ledger_data` (`from_label`, `to_label`, `metric_label`, `metric_value`).
   - `Diorama3DScene`: Full-bleed 1920x1080 stylized 3D Blender Cycles scene. MUST provide a rich `diorama_prompt` (NO 2D anime, NO text).
5. `hud_badge`: Every shot MUST include a concise 2-4 word forensic tag (e.g. "EXHIBIT A // ANOM").
6. `sfx_cue`: Choose from "sub_drop", "whoosh", "pop", "shutter".
7. Set `media_path` to "", `media_type` to "none", and `actual_duration_sec` to 0.0.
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
        f"Create a 12-shot continuous broadcast documentary storyboard (~40-45 seconds total) about:\n"
        f"{topic.strip()}\n\n"
        "Include all 5 V3 templates across the 12 shots (`Cyber3DPhoneScene`, `Network3DGlobeScene`, "
        "`RealBrollScene`, `HighResEvidenceScene`, `Diorama3DScene`), never repeat consecutive templates, "
        "always populate `chat_messages` for `Cyber3DPhoneScene` and `ledger_data` for `Network3DGlobeScene`, "
        "and make all 12 sentences flow seamlessly as one continuous documentary voiceover."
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
                    f"CRITICAL: The 'shots' array MUST contain 11 to 13 objects (shot_id 1..12). "
                    f"Every Cyber3DPhoneScene MUST have non-empty chat_messages, and every "
                    f"Network3DGlobeScene MUST have non-null ledger_data. "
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
                    max_tokens=6000,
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
                                f"Your previous JSON failed Pydantic validation:\n{exc}\n\n"
                                "Fix this immediately: output a single JSON object with 12 shots "
                                "(shot_id 1..12), alternating templates, non-empty chat_messages on "
                                "Cyber3DPhoneScene, and non-null ledger_data on Network3DGlobeScene."
                            ),
                        }
                    )

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached V3 storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"v3_{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] V3 cache hit: {cached_path}")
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
    print(
        f"[01_script_director] Saved V3 storyboard ({len(storyboard.shots)} shots) "
        f"to {cached_path} and {LATEST_STORYBOARD_PATH}"
    )
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated V3 10-14 beat documentary storyboard JSON."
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
