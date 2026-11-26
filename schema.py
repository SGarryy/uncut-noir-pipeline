"""Strict Pydantic schema and validation rules for the V4 After Hour Theories x Cold Ledger pipeline."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, model_validator

TemplateName = Literal[
    "CinematicMotionScene",
    "ForensicPhoneUIScene",
    "LedgerNetworkScene",
    "EvidenceSpotlightScene",
]
SpeakerName = Literal["narrator", "character_a"]
SfxCue = Literal["sub_drop", "whoosh", "pop", "shutter"]
MediaType = Literal["video", "image", "none"]


class ChatMessage(BaseModel):
    """Single intercepted chat bubble for ForensicPhoneUIScene."""

    sender: str = Field(..., min_length=1)
    text: str = Field(..., min_length=1)
    incoming: bool
    timestamp: str = Field(default="02:14 UTC")


class LedgerData(BaseModel):
    """Telemetry connection metadata for LedgerNetworkScene."""

    from_label: str = Field(..., min_length=1)
    to_label: str = Field(..., min_length=1)
    metric_label: str = Field(..., min_length=1)
    metric_value: str = Field(..., min_length=1)


class Shot(BaseModel):
    """Single V4 fast-cut (~3.0s) clause-level documentary beat."""

    shot_id: int = Field(..., ge=1, description="Sequential 1-based shot index.")
    speaker: SpeakerName
    narration: str = Field(
        ...,
        min_length=1,
        description="1 short clause-level beat (6-10 words) flowing seamlessly into the next shot.",
    )
    template: TemplateName
    subject_noun: str = Field(..., min_length=1)
    diorama_prompt: str = Field(
        ...,
        min_length=1,
        description="Detailed visual scene prompt adhering to the locked V4 dark 3D documentary style.",
    )
    hud_badge: str = Field(
        default="",
        description="Concise 2-4 word forensic tag, e.g. 'EXHIBIT A // ANOM'.",
    )
    chat_messages: List[ChatMessage] = Field(default_factory=list)
    ledger_data: Optional[LedgerData] = Field(default=None)
    sfx_cue: SfxCue
    media_path: str = Field(default="")
    media_type: MediaType = Field(default="none")
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    """Root V4 storyboard enforcing 16-22 fast beats and template alternation."""

    topic: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    style_angle: str = Field(..., min_length=1)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v4_rules(self) -> "Storyboard":
        if not (16 <= len(self.shots) <= 22):
            raise ValueError(
                f"V4 pipeline requires 16 to 22 shots, got {len(self.shots)}."
            )

        for idx in range(len(self.shots)):
            shot = self.shots[idx]
            if idx > 0 and shot.template == self.shots[idx - 1].template:
                raise ValueError(
                    f"Consecutive shots {self.shots[idx - 1].shot_id} and "
                    f"{shot.shot_id} cannot share template '{shot.template}'."
                )
            if shot.template == "ForensicPhoneUIScene" and not shot.chat_messages:
                raise ValueError(
                    f"Shot {shot.shot_id} uses ForensicPhoneUIScene and requires non-empty chat_messages."
                )
            if shot.template == "LedgerNetworkScene" and shot.ledger_data is None:
                raise ValueError(
                    f"Shot {shot.shot_id} uses LedgerNetworkScene and requires ledger_data."
                )

        return self
