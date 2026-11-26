"""Strict Pydantic schema and validation rules for the V2 Uncut Society storyboard."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, model_validator

TemplateName = Literal[
    "RealClipScene",
    "EvidenceFocusScene",
    "EncryptedChatScene",
    "LedgerTrailScene",
    "Diorama3DScene",
]
SpeakerName = Literal["narrator", "character_a"]
SfxCue = Literal["sub_drop", "whoosh", "pop", "shutter"]
MediaType = Literal["video", "image", "none"]


class ChatMessage(BaseModel):
    """Single intercepted chat bubble for EncryptedChatScene."""

    sender: str = Field(..., min_length=1)
    text: str = Field(..., min_length=1)
    incoming: bool


class LedgerData(BaseModel):
    """Network/ledger transfer arc metadata for LedgerTrailScene."""

    from_label: str = Field(..., min_length=1)
    to_label: str = Field(..., min_length=1)
    metric_label: str = Field(..., min_length=1)
    metric_value: str = Field(..., min_length=1)


class Shot(BaseModel):
    """Single V2 fast-cut documentary beat matching PRD_V2 Section 3."""

    shot_id: int = Field(..., ge=1, description="Sequential 1-based shot index.")
    speaker: SpeakerName
    narration: str = Field(
        ...,
        min_length=1,
        description="1 short punchy sentence, 8-14 words.",
    )
    template: TemplateName
    subject_noun: str = Field(
        ...,
        min_length=1,
        description="Exact physical subject on screen.",
    )
    yt_search_query: str = Field(
        default="",
        description="Targeted query for real B-roll/news/agency footage.",
    )
    photo_search_query: str = Field(
        default="",
        description="Targeted query for Wikimedia Commons real evidence photo.",
    )
    diorama_prompt: str = Field(
        default="",
        description="Full-frame stylized 3D Blender Cycles diorama prompt, NO 2D anime.",
    )
    hud_badge: str = Field(
        default="",
        description="Short 2-4 word forensic tag, e.g. 'EXHIBIT A // ANOM DEVICE'.",
    )
    chat_messages: List[ChatMessage] = Field(default_factory=list)
    ledger_data: Optional[LedgerData] = Field(default=None)
    sfx_cue: SfxCue
    media_path: str = Field(default="")
    media_type: MediaType = Field(default="none")
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    """Root V2 storyboard enforcing 12-18 fast beats and template alternation."""

    topic: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    style_angle: str = Field(..., min_length=1)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v2_rules(self) -> "Storyboard":
        if not (12 <= len(self.shots) <= 18):
            raise ValueError(
                f"V2 pipeline requires 12 to 18 shots, got {len(self.shots)}."
            )

        for idx in range(len(self.shots)):
            shot = self.shots[idx]
            if idx > 0 and shot.template == self.shots[idx - 1].template:
                raise ValueError(
                    f"Consecutive shots {self.shots[idx - 1].shot_id} and "
                    f"{shot.shot_id} cannot share template '{shot.template}'."
                )
            if shot.template == "EncryptedChatScene" and not shot.chat_messages:
                raise ValueError(
                    f"Shot {shot.shot_id} uses EncryptedChatScene and requires non-empty chat_messages."
                )
            if shot.template == "LedgerTrailScene" and shot.ledger_data is None:
                raise ValueError(
                    f"Shot {shot.shot_id} uses LedgerTrailScene and requires ledger_data."
                )

        return self
