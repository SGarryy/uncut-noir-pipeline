"""Strict Pydantic schema and validation rules for V5 3D Financial Fraud Documentary."""

from typing import List, Literal
from pydantic import BaseModel, Field, model_validator

CameraAngle = Literal[
    "wide_establishing",
    "ots_terminal",
    "closeup_reaction",
    "low_angle_racks",
    "whip_loss_counter",
]
CharacterAction = Literal[
    "idle_typing",
    "frantic_keystrokes",
    "shocked_lean_back",
    "panicked_head_grab",
]
ScreenState = Literal[
    "normal_ticker",
    "fake_password",
    "margin_call",
    "loss_counter",
]
SpeakerName = Literal["narrator", "character_a"]
SfxCue = Literal["sub_drop", "whoosh", "pop", "shutter", "keystroke"]


class Shot(BaseModel):
    """Single 3.0-3.5s camera beat inside the 3D Trading Floor & Server Room world."""

    shot_id: int = Field(..., ge=1)
    speaker: SpeakerName = Field(default="narrator")
    narration: str = Field(
        ...,
        min_length=1,
        description="Short spoken documentary clause (7-11 words) using natural contractions.",
    )
    camera_angle: CameraAngle
    character_action: CharacterAction
    screen_state: ScreenState
    hud_metric: str = Field(
        default="",
        description="Optional short visual callout badge (e.g. '-$7.2B EXPOSURE').",
    )
    sfx_cue: SfxCue
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    """Root V5 storyboard enforcing 10-12 fast camera beats and alternating camera angles."""

    topic: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v5_rules(self) -> "Storyboard":
        if not (10 <= len(self.shots) <= 12):
            raise ValueError(
                f"V5 prototype requires 10 to 12 beats, got {len(self.shots)}."
            )

        for idx in range(1, len(self.shots)):
            if self.shots[idx].camera_angle == self.shots[idx - 1].camera_angle:
                raise ValueError(
                    f"Consecutive beats {self.shots[idx - 1].shot_id} and "
                    f"{self.shots[idx].shot_id} cannot repeat camera_angle "
                    f"'{self.shots[idx].camera_angle}'."
                )

        return self
