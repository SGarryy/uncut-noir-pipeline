"""Strict Pydantic schema and validation rules for the documentary storyboard."""

from typing import List, Literal
from pydantic import BaseModel, Field, model_validator

TemplateName = Literal[
    "HumanCutoutScene",
    "ArchivalHighlightScene",
    "MapRouteScene",
    "CaseQuoteScene",
]
SpeakerName = Literal["narrator", "character_a"]
CameraMotion = Literal["push_in", "pull_out", "tilt_left", "drift_right"]
SfxCue = Literal["sub_drop", "whoosh", "paper_rustle", "glitch"]


class Shot(BaseModel):
    """Single documentary shot contract matching PRD Section 3."""

    shot_id: int = Field(..., ge=1, description="Sequential 1-based shot index.")
    template: TemplateName = Field(
        ...,
        description="Visual template. Consecutive shots must not share the same template.",
    )
    speaker: SpeakerName = Field(
        ...,
        description="Voice role: 'narrator' for main narration or 'character_a' for micro-dialogue.",
    )
    narration: str = Field(
        ...,
        min_length=1,
        description="10-16 words; punchy documentary tone or micro-dialogue line.",
    )
    visual_prompt: str = Field(
        ...,
        min_length=1,
        description="Scene or character description without style suffix.",
    )
    highlight_phrase: str = Field(
        ...,
        min_length=1,
        description="Exact 2-5 words from narration or document to highlight.",
    )
    map_from: str = Field(
        default="",
        description="Origin city name (only used for MapRouteScene, else empty string).",
    )
    map_to: str = Field(
        default="",
        description="Destination city name (only used for MapRouteScene, else empty string).",
    )
    camera_motion: CameraMotion
    sfx_cue: SfxCue
    actual_duration_sec: float = Field(
        default=0.0,
        ge=0.0,
        description="Exact spoken audio duration in seconds populated by 02_voice_and_subs.py.",
    )
    image_path: str = Field(
        default="",
        description="Generated visual asset path populated by 03_visual_factory.py.",
    )


class Storyboard(BaseModel):
    """Root storyboard contract enforcing V1 MVP shot count and template pacing."""

    project_title: str = Field(..., min_length=1)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v1_mvp_rules(self) -> "Storyboard":
        if len(self.shots) != 7:
            raise ValueError(f"V1 MVP requires exactly 7 shots, got {len(self.shots)}.")

        for idx in range(1, len(self.shots)):
            if self.shots[idx].template == self.shots[idx - 1].template:
                raise ValueError(
                    f"Consecutive shots {self.shots[idx - 1].shot_id} and "
                    f"{self.shots[idx].shot_id} cannot share template "
                    f"'{self.shots[idx].template}'."
                )

        return self
