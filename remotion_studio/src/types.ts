export type TemplateName =
  | "HumanCutoutScene"
  | "ArchivalHighlightScene"
  | "MapRouteScene"
  | "CaseQuoteScene";

export type SpeakerName = "narrator" | "character_a";

export type CameraMotion =
  | "push_in"
  | "pull_out"
  | "tilt_left"
  | "drift_right";

export type SfxCue = "sub_drop" | "whoosh" | "paper_rustle" | "glitch";

export interface Shot {
  shot_id: number;
  template: TemplateName;
  speaker: SpeakerName;
  narration: string;
  visual_prompt: string;
  highlight_phrase: string;
  map_from: string;
  map_to: string;
  camera_motion: CameraMotion;
  sfx_cue: SfxCue;
  actual_duration_sec: number;
  image_path: string;
}

export interface Storyboard {
  project_title: string;
  shots: Shot[];
}
