from __future__ import annotations

from typing import List, Literal

from pydantic import BaseModel, Field, model_validator

SceneSet = Literal[
    "DaylightTradingFloor3D",
    "SecretBackroomTerminal3D",
    "GlobalMarketTicker3D",
    "ExecutiveBoardroom3D",
    "FederalCourtroom3D",
]

CharacterPose = Literal[
    "typing",
    "gesturing",
    "pointing",
    "panicked_hands_on_head",
    "defending",
]

CameraPreset = Literal[
    "establish_wide",
    "hero_low_angle",
    "ots_focus",
    "reaction_closeup",
    "dramatic_push",
]

SpeakerType = Literal["narrator", "character_a"]

SfxCue = Literal[
    "sub_drop",
    "whoosh",
    "pop",
    "shutter",
    "keystroke",
]


class Shot(BaseModel):
    shot_id: int = Field(..., ge=1, le=12)
    speaker: SpeakerType = "narrator"
    narration: str = Field(..., min_length=4, max_length=260)
    scene_set: SceneSet
    character_pose: CharacterPose
    camera_preset: CameraPreset
    hud_metric: str = ""
    sfx_cue: SfxCue = "whoosh"
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    topic: str = Field(..., min_length=3, max_length=240)
    title: str = Field(..., min_length=3, max_length=160)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v6_rules(self) -> "Storyboard":
        if not (10 <= len(self.shots) <= 12):
            raise ValueError(
                f"V6 pipeline requires 10 to 12 shots for 3.2s pacing, got {len(self.shots)}."
            )

        for idx, shot in enumerate(self.shots):
            expected_id = idx + 1
            if shot.shot_id != expected_id:
                raise ValueError(
                    f"Shot at index {idx} must have shot_id={expected_id}, got {shot.shot_id}."
                )
            if idx > 0 and shot.scene_set == self.shots[idx - 1].scene_set:
                raise ValueError(
                    f"Consecutive shots {shot.shot_id - 1} and {shot.shot_id} cannot share "
                    f"scene_set '{shot.scene_set}'."
                )

        present_sets = {shot.scene_set for shot in self.shots}
        required_sets = {
            "DaylightTradingFloor3D",
            "SecretBackroomTerminal3D",
            "GlobalMarketTicker3D",
            "ExecutiveBoardroom3D",
            "FederalCourtroom3D",
        }
        missing_sets = sorted(required_sets - present_sets)
        if missing_sets:
            raise ValueError(
                f"V6 Storyboard must showcase all 5 distinct 3D sets; missing: {missing_sets}"
            )

        return self
