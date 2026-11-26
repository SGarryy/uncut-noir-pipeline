import React from "react";
import { AbsoluteFill, Series } from "remotion";
import type { Shot, Storyboard } from "./types";
import { Diorama3DScene } from "./templates/Diorama3DScene";
import { EncryptedChatScene } from "./templates/EncryptedChatScene";
import { EvidenceFocusScene } from "./templates/EvidenceFocusScene";
import { LedgerTrailScene } from "./templates/LedgerTrailScene";
import { RealClipScene } from "./templates/RealClipScene";

const renderShotTemplate = (shot: Shot): React.ReactNode => {
  switch (shot.template) {
    case "RealClipScene":
      return <RealClipScene shot={shot} />;
    case "EvidenceFocusScene":
      return <EvidenceFocusScene shot={shot} />;
    case "EncryptedChatScene":
      return <EncryptedChatScene shot={shot} />;
    case "LedgerTrailScene":
      return <LedgerTrailScene shot={shot} />;
    case "Diorama3DScene":
      return <Diorama3DScene shot={shot} />;
    default:
      return <Diorama3DScene shot={shot} />;
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14" }}>
      <Series>
        {shots.map((shot) => {
          const durationInFrames = Math.max(
            1,
            Math.ceil((shot.actual_duration_sec || 2.6) * 30)
          );
          return (
            <Series.Sequence
              key={shot.shot_id}
              durationInFrames={durationInFrames}
            >
              {renderShotTemplate(shot)}
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
