"""Stage 1 (V2): Generate and cache a fast-cut 14-16 beat Uncut Society storyboard JSON."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

SYSTEM_PROMPT = """You are the showrunner and director for the "Uncut Society" autonomous documentary engine, fusing the pacing and visual grammar of Cold Ledger, Fern, and Ziro History.

Output ONLY valid JSON matching the V2 Storyboard schema with these strict rules:
1. Shot count: Generate 14 to 16 fast, punchy documentary micro-beats (validation requires 12 to 18 shots; aim for 14-16).
2. Narration: Each shot's narration MUST be 1 short punchy sentence (8-14 words, ~2.5 seconds spoken).
3. Consecutive template rule: shots[i].template MUST NOT equal shots[i-1].template.
4. Literal Visual-to-Noun Locking:
   - RealClipScene: Use whenever narration mentions real events, agencies, press conferences, raids, or physical real-world footage. Provide a specific `yt_search_query` (e.g. "FBI Operation Trojan Shield ANOM press conference") AND a fallback `photo_search_query` and `diorama_prompt`.
   - EvidenceFocusScene: Use when highlighting a specific real-world physical object, person, courthouse, or document. Provide a clean, encyclopedic `photo_search_query` suitable for Wikimedia Commons (e.g. "Google Pixel smartphone", "Federal Bureau of Investigation seal", "Handcuffs police").
   - EncryptedChatScene: Use for intercepted criminal messages or covert dialogue. Populate `chat_messages` with 2-3 realistic short messages (`sender`, `text`, `incoming`), AND provide a dark cyber `diorama_prompt` for the 3D background plate.
   - LedgerTrailScene: Use when explaining scale, message volume, money flow, or global network topology. Populate `ledger_data` (`from_label`, `to_label`, `metric_label`, `metric_value`) AND provide a dark server/map `diorama_prompt` for the 3D background plate.
   - Diorama3DScene: Use for behind-the-scenes reconstructions, clandestine meetings, or technical setups. Provide a rich full-frame 3D Blender Cycles `diorama_prompt` (NO 2D anime, NO flat backgrounds).
5. `hud_badge`: Every shot MUST include a crisp 2-4 word forensic tag (e.g., "EXHIBIT A // ANOM PHONE", "INTERCEPT // 2021").
6. `sfx_cue`: Choose from "sub_drop", "whoosh", "pop", "shutter" (use "pop" for EncryptedChatScene, "shutter" for EvidenceFocusScene).
7. Leave `media_path` as "", `media_type` as "none", and `actual_duration_sec` as 0.0.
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
        f"Create a fast-cut 14-16 beat V2 documentary storyboard (~40 seconds total) about:\n"
        f"{topic.strip()}\n\n"
        "Use a balanced mix of RealClipScene, EvidenceFocusScene, EncryptedChatScene, "
        "LedgerTrailScene, and Diorama3DScene. Lock every shot's visual directly to its "
        "subject_noun, alternate templates on every cut, and keep narration tight (8-14 words per beat)."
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
                    f"CRITICAL: The 'shots' array MUST contain 14 to 16 objects (shot_id 1..14/15/16). "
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
                                "Fix this immediately: output a single JSON object with EXACTLY 14 shots "
                                "(shot_id 1 through 14) and ensure no two consecutive shots share the same template."
                            ),
                        }
                    )

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached V2 storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"v2_{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] V2 cache hit: {cached_path}")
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
        f"[01_script_director] Saved V2 storyboard ({len(storyboard.shots)} shots) "
        f"to {cached_path} and {LATEST_STORYBOARD_PATH}"
    )
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated V2 14-16 beat documentary storyboard JSON."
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
