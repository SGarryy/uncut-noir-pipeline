from __future__ import annotations

from collections import Counter
from typing import List, Literal

from pydantic import BaseModel, Field, model_validator

SceneSet = Literal[
    "DaylightTradingFloor3D",
    "SecretBackroomTerminal3D",
    "NewspaperHeadline3D",
    "EuropeNetworkMap3D",
    "GlobalMarketTicker3D",
    "ExecutiveBoardroom3D",
    "FederalCourtroom3D",
]

CameraMove = Literal[
    "dolly_out",
    "lateral_truck",
    "orbital_arc",
    "crane_drop",
    "static_tripod",
]

CharacterPose = Literal[
    "typing",
    "gesturing",
    "pointing",
    "panicked_hands_on_head",
    "defending",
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
    shot_id: int = Field(..., ge=1, le=14)
    speaker: SpeakerType = "narrator"
    narration: str = Field(..., min_length=4, max_length=260)
    scene_set: SceneSet
    character_pose: CharacterPose
    camera_move: CameraMove
    hud_metric: str = ""
    sfx_cue: SfxCue = "whoosh"
    actual_duration_sec: float = Field(default=0.0, ge=0.0)


class Storyboard(BaseModel):
    topic: str = Field(..., min_length=3, max_length=240)
    title: str = Field(..., min_length=3, max_length=160)
    shots: List[Shot]

    @model_validator(mode="after")
    def validate_v7_rules(self) -> "Storyboard":
        if not (12 <= len(self.shots) <= 14):
            raise ValueError(
                f"V7 pipeline requires 12 to 14 beats (~42-48s), got {len(self.shots)}."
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
            if idx > 0 and shot.camera_move == self.shots[idx - 1].camera_move:
                raise ValueError(
                    f"Consecutive shots {shot.shot_id - 1} and {shot.shot_id} cannot share "
                    f"camera_move '{shot.camera_move}'."
                )

        counts = Counter(shot.scene_set for shot in self.shots)
        overused = {name: cnt for name, cnt in counts.items() if cnt > 2}
        if overused:
            raise ValueError(
                f"No single scene_set may appear more than twice; overused: {overused}"
            )

        required_sets = {
            "DaylightTradingFloor3D",
            "SecretBackroomTerminal3D",
            "NewspaperHeadline3D",
            "EuropeNetworkMap3D",
            "GlobalMarketTicker3D",
            "ExecutiveBoardroom3D",
            "FederalCourtroom3D",
        }
        missing_sets = sorted(required_sets - set(counts.keys()))
        if missing_sets:
            raise ValueError(
                f"V7 Storyboard must showcase all 7 distinct 3D sets; missing: {missing_sets}"
            )

        return self
