"""Strict Pydantic schema and validation rules for the V3 Broadcast 3D pipeline."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, model_validator

TemplateName = Literal[
    "Cyber3DPhoneScene",
    "Network3DGlobeScene",
    "RealBrollScene",
    "HighResEvidenceScene",
    "Diorama3DScene",
]
SpeakerName = Literal["narrator", "character_a"]
SfxCue = Literal["sub_drop", "whoosh", "pop", "shutter"]
MediaType = Literal["video", "image", "none"]


class ChatMessage(BaseModel):
    """Single intercepted chat bubble for Cyber3DPhoneScene."""

    sender: str = Field(..., min_length=1)
    text: str = Field(..., min_length=1)
    incoming: bool


class LedgerData(BaseModel):
    """Global network/telemetry metadata for Network3DGlobeScene."""

    from_label: str = Field(..., min_length=1)
    to_label: str = Field(..., min_length=1)
    metric_label: str = Field(..., min_length=1)
    metric_value: str = Field(..., min_length=1)


class Shot(BaseModel):
    """Single V3 broadcast documentary beat."""

    shot_id: int = Field(..., ge=1, description="Sequential 1-based shot index.")
    speaker: SpeakerName
    narration: str = Field(
        ...,
        min_length=1,
        description="1 crisp documentary sentence (8-12 words) flowing into a continuous script.",
    )
    template: TemplateName
    subject_noun: str = Field(
        ...,
        min_length=1,
        description="Exact physical subject on screen.",
    )
    yt_search_query: str = Field(
        default="",
        description="Targeted Pexels/stock B-roll search query for RealBrollScene.",
    )
    photo_search_query: str = Field(
        default="",
        description="Targeted encyclopedic query for Wikimedia Commons (>=1200px) real photo.",
    )
    diorama_prompt: str = Field(
        default="",
        description="Full-frame stylized 3D Blender Cycles diorama prompt.",
    )
    hud_badge: str = Field(
        default="",
        description="Short 2-4 word forensic tag, e.g. 'EXHIBIT A // ANOM'.",
    )
    chat_messages: List[ChatMessage] = Field(default_factory=list)
    ledger_data: Optional[LedgerData] = Field(default=None)
    sfx_cue: SfxCue
    media_path: str = Field(default="")
    media_type: MediaType = Field(default="none")
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    """Root V3 storyboard enforcing 10-14 smooth shots and template alternation."""

    topic: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    style_angle: str = Field(..., min_length=1)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v3_rules(self) -> "Storyboard":
        if not (10 <= len(self.shots) <= 14):
            raise ValueError(
                f"V3 pipeline requires 10 to 14 shots, got {len(self.shots)}."
            )

        for idx in range(len(self.shots)):
            shot = self.shots[idx]
            if idx > 0 and shot.template == self.shots[idx - 1].template:
                raise ValueError(
                    f"Consecutive shots {self.shots[idx - 1].shot_id} and "
                    f"{shot.shot_id} cannot share template '{shot.template}'."
                )
            if shot.template == "Cyber3DPhoneScene" and not shot.chat_messages:
                raise ValueError(
                    f"Shot {shot.shot_id} uses Cyber3DPhoneScene and requires non-empty chat_messages."
                )
            if shot.template == "Network3DGlobeScene" and shot.ledger_data is None:
                raise ValueError(
                    f"Shot {shot.shot_id} uses Network3DGlobeScene and requires ledger_data."
                )

        return self
