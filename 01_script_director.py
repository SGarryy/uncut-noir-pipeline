"""Stage 1 (V7): Fact-grounded 12-14 beat investigative script across 7 cinema 3D sets."""

import argparse
import hashlib
import json
from pathlib import Path

from google import genai
from google.genai import types
from groq import Groq

from config import GEMINI_API_KEY, GROQ_API_KEY, LATEST_STORYBOARD_PATH, SCRIPTS_CACHE_DIR
from schema import Storyboard

SYSTEM_PROMPT = """You are writing an investigative financial documentary short ("How Jérôme Kerviel Lost $7.2 Billion at Société Générale") rendered across 7 cinema-grade 3D sets.

Output ONLY valid JSON matching the V7 Storyboard schema with these strict rules:
1. Beat count: Generate 12 to 14 crisp investigative beats (total ~100-112 words, ~42-48 seconds spoken, ~3.4-3.8s per beat). Keep each beat punchy (7-10 words).
2. Concrete Verified Facts: Mention Jérôme Kerviel, Société Générale in Paris, January 2008, €49.9 billion in hidden European index futures, forged/fake counterparty confirmation emails (e.g. Click Options) fooling internal compliance, and the €4.9 billion ($7.2 billion) emergency sell-off loss.
3. Spoken Delivery Style: Natural spoken documentary cadence with contractions ("wasn't", "didn't", "he'd"), crisp hooks, and rhythmic pauses. Always set `speaker` to "narrator".
4. All 7 3D Sets (`scene_set`):
   - "DaylightTradingFloor3D" (Kerviel's triple-monitor Delta One desk & floor coworkers)
   - "SecretBackroomTerminal3D" (compliance workstation, forged counterparty email screens, folders)
   - "NewspaperHeadline3D" (spotlighted investigative desk with Le Monde & Financial Times front pages)
   - "EuropeNetworkMap3D" (3D Western Europe war-room map showing €49.9B futures flows: Paris, Frankfurt, London)
   - "GlobalMarketTicker3D" (elevated command floor with curved red crash bars & -$7.2B loss wall)
   - "ExecutiveBoardroom3D" (glass-and-mahogany Jan 20, 2008 emergency board meeting over Paris skyline)
   - "FederalCourtroom3D" (wood-paneled Parisian criminal courtroom with raised judge's bench & brass mics)
   - Consecutive beats MUST NOT share `scene_set`, ALL 7 sets MUST appear, and NO set may appear more than twice!
5. Varied Cinema Camera (`camera_move`): Choose from "dolly_out", "lateral_truck", "orbital_arc", "crane_drop", "static_tripod". Consecutive beats MUST NOT share `camera_move`.
6. Character Acting (`character_pose`): Match beat ("typing", "gesturing", "pointing", "panicked_hands_on_head", "defending").
7. `hud_metric`: Optional short reference label (kept empty `""` or brief tag; rendered in 3D props only).
8. `sfx_cue`: Choose from "sub_drop", "whoosh", "pop", "shutter", "keystroke".
9. Set `actual_duration_sec` to 0.0 on all beats.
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


def _research_facts_with_google_search(topic: str) -> str:
    """Use Gemini Google Search Grounding to fetch verified case facts when available."""
    fallback_facts = (
        "Verified baseline facts: In January 2008 at Société Générale in Paris, Delta One trader "
        "Jérôme Kerviel secretly built €49.9 billion in unauthorized European equity index futures "
        "positions (Euro Stoxx 50, DAX, FTSE). He concealed net exposure using fictitious trades and "
        "forged internal counterparty confirmation emails (such as Click Options) to fool compliance. "
        "Executives uncovered the positions on January 18-20, 2008, and during an emergency three-day "
        "liquidation on January 21-23, 2008, the bank realized a €4.9 billion ($7.2 billion) trading loss."
    )
    if not GEMINI_API_KEY:
        return fallback_facts

    client = genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            timeout=30_000,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )
    for model_name in GEMINI_MODELS:
        try:
            print(f"[01_script_director] Google Search grounding via {model_name}...")
            resp = client.models.generate_content(
                model=model_name,
                contents=(
                    f"Verify the exact historical timeline, euro/dollar figures, fake counterparty emails, "
                    f"and courtroom aftermath for: {topic}. Summarize in 5 concise factual bullets."
                ),
                config=types.GenerateContentConfig(
                    tools=[{"google_search": {}}],
                    temperature=0.2,
                ),
            )
            if resp.text and len(resp.text.strip()) > 60:
                print(f"[01_script_director] Grounded facts retrieved via {model_name}.")
                return resp.text.strip()
        except Exception as exc:
            print(f"[01_script_director] Search grounding ({model_name}) error: {exc}")

    return fallback_facts


def _build_user_prompt(topic: str, grounded_facts: str) -> str:
    return (
        f"Topic: {topic.strip()}\n\n"
        f"Grounded Facts:\n{grounded_facts}\n\n"
        "Write a tight, fast-paced 13-beat (~105 words total, ~44s spoken—7 to 9 words per beat) investigative script using all 7 "
        "distinct 3D sets (each appearing 1-2 times, never consecutively) and alternating camera_move values. "
        "Follow the chronological arc: Paris Delta One desk -> forged counterparty emails -> €49.9B European "
        "futures buildup -> Jan 20, 2008 emergency boardroom discovery -> €4.9B ($7.2B) liquidation crash -> "
        "global front-page headlines -> Parisian criminal courtroom."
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
                    temperature=0.65,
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
                    f"CRITICAL: Return 12 to 14 beats covering all 7 scene_set values (max 2 each, no consecutive repeat) "
                    f"and alternating camera_move values. Strictly conform to this JSON Schema:\n{schema_json}"
                ),
            },
            {"role": "user", "content": prompt},
        ]
        for attempt in range(1, 4):
            try:
                print(f"[01_script_director] Calling Groq ({model_name}, attempt {attempt}/3)...")
                completion = client.chat.completions.create(
                    model=model_name,
                    messages=messages,
                    response_format={"type": "json_object"},
                    temperature=0.55,
                    max_tokens=5000,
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
                if attempt < 3:
                    messages.append(
                        {
                            "role": "user",
                            "content": (
                                f"Validation error:\n{exc}\n\n"
                                "Fix immediately: return 13 beats (shot_id 1..13), all 7 scene_set values used "
                                "(each 1-2 times, never adjacent), and never repeat consecutive camera_move."
                            ),
                        }
                    )

    raise RuntimeError(f"All Groq models failed: {last_exc}")


def run_director(topic: str) -> Path:
    """Generate or load cached V7 storyboard for the given topic."""
    SCRIPTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    topic_digest = _topic_hash(topic)
    cached_path = SCRIPTS_CACHE_DIR / f"v7_{topic_digest}.json"

    if cached_path.exists() and cached_path.stat().st_size > 0:
        print(f"[01_script_director] V7 cache hit: {cached_path}")
        storyboard = Storyboard.model_validate_json(cached_path.read_text(encoding="utf-8"))
        LATEST_STORYBOARD_PATH.write_text(
            storyboard.model_dump_json(indent=2), encoding="utf-8"
        )
        return cached_path

    grounded_facts = _research_facts_with_google_search(topic)
    prompt = _build_user_prompt(topic, grounded_facts)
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
        f"[01_script_director] Saved V7 storyboard ({len(storyboard.shots)} beats, {word_count} words) "
        f"to {cached_path} and {LATEST_STORYBOARD_PATH}"
    )
    return cached_path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate a validated V7 12-14 beat fact-grounded 3D documentary storyboard JSON."
    )
    parser.add_argument("--topic", required=True, help="Documentary topic prompt.")
    args = parser.parse_args()
    run_director(args.topic)


if __name__ == "__main__":
    main()
