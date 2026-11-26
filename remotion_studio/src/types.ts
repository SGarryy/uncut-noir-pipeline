export type TemplateName =
  | "Cyber3DPhoneScene"
  | "Network3DGlobeScene"
  | "RealBrollScene"
  | "HighResEvidenceScene"
  | "Diorama3DScene";

export type SpeakerName = "narrator" | "character_a";

export type SfxCue = "sub_drop" | "whoosh" | "pop" | "shutter";

export type MediaType = "video" | "image" | "none";

export interface ChatMessage {
  sender: string;
  text: string;
  incoming: boolean;
}

export interface LedgerData {
  from_label: string;
  to_label: string;
  metric_label: string;
  metric_value: string;
}

export interface Shot {
  shot_id: number;
  speaker: SpeakerName;
  narration: string;
  template: TemplateName;
  subject_noun: string;
  yt_search_query: string;
  photo_search_query: string;
  diorama_prompt: string;
  hud_badge: string;
  chat_messages: ChatMessage[];
  ledger_data: LedgerData | null;
  sfx_cue: SfxCue;
  media_path: string;
  media_type: MediaType;
  actual_duration_sec: number;
}

export interface Storyboard {
  topic: string;
  title: string;
  style_angle: string;
  shots: Shot[];
}
