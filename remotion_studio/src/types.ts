export type CameraAngle =
  | "wide_establishing"
  | "ots_terminal"
  | "closeup_reaction"
  | "low_angle_racks"
  | "whip_loss_counter";

export type CharacterAction =
  | "idle_typing"
  | "frantic_keystrokes"
  | "shocked_lean_back"
  | "panicked_head_grab";

export type ScreenState =
  | "normal_ticker"
  | "fake_password"
  | "margin_call"
  | "loss_counter";

export type SpeakerName = "narrator" | "character_a";

export type SfxCue = "sub_drop" | "whoosh" | "pop" | "shutter" | "keystroke";

export interface Shot {
  shot_id: number;
  speaker: SpeakerName;
  narration: string;
  camera_angle: CameraAngle;
  character_action: CharacterAction;
  screen_state: ScreenState;
  hud_metric: string;
  sfx_cue: SfxCue;
  actual_duration_sec: number;
}

export interface Storyboard {
  topic: string;
  title: string;
  shots: Shot[];
}
