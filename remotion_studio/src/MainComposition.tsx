import React from "react";
import { AbsoluteFill, Series } from "remotion";
import type { Shot, Storyboard } from "./types";
import { Cyber3DPhoneScene } from "./templates/Cyber3DPhoneScene";
import { Diorama3DScene } from "./templates/Diorama3DScene";
import { HighResEvidenceScene } from "./templates/HighResEvidenceScene";
import { Network3DGlobeScene } from "./templates/Network3DGlobeScene";
import { RealBrollScene } from "./templates/RealBrollScene";

const renderShotTemplate = (shot: Shot): React.ReactNode => {
  switch (shot.template) {
    case "Cyber3DPhoneScene":
      return <Cyber3DPhoneScene shot={shot} />;
    case "Network3DGlobeScene":
      return <Network3DGlobeScene shot={shot} />;
    case "RealBrollScene":
      return <RealBrollScene shot={shot} />;
    case "HighResEvidenceScene":
      return <HighResEvidenceScene shot={shot} />;
    case "Diorama3DScene":
      return <Diorama3DScene shot={shot} />;
    default:
      return <Diorama3DScene shot={shot} />;
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16" }}>
      <Series>
        {shots.map((shot) => {
          const durationInFrames = Math.max(
            1,
            Math.ceil((shot.actual_duration_sec || 3.4) * 30)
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
