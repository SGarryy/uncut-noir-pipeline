export type SceneSet =
  | "DaylightTradingFloor3D"
  | "SecretBackroomTerminal3D"
  | "GlobalMarketTicker3D"
  | "ExecutiveBoardroom3D"
  | "FederalCourtroom3D";

export type CharacterPose =
  | "typing"
  | "gesturing"
  | "pointing"
  | "panicked_hands_on_head"
  | "defending";

export type CameraPreset =
  | "establish_wide"
  | "hero_low_angle"
  | "ots_focus"
  | "reaction_closeup"
  | "dramatic_push";

export type SpeakerName = "narrator" | "character_a";

export type SfxCue = "sub_drop" | "whoosh" | "pop" | "shutter" | "keystroke";

export interface Shot {
  shot_id: number;
  speaker: SpeakerName;
  narration: string;
  scene_set: SceneSet;
  character_pose: CharacterPose;
  camera_preset: CameraPreset;
  hud_metric: string;
  sfx_cue: SfxCue;
  actual_duration_sec: number;
}

export interface Storyboard {
  topic: string;
  title: string;
  shots: Shot[];
}

export type FaceExpression =
  | "neutral"
  | "focused"
  | "shocked"
  | "panicked"
  | "serious";

export interface CameraKeyframe {
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromTarget: [number, number, number];
  toTarget: [number, number, number];
  fov?: number;
}
