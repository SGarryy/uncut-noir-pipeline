import React from "react";
import { AbsoluteFill, Series } from "remotion";
import type { Shot, Storyboard } from "./types";
import { CinematicMotionScene } from "./templates/CinematicMotionScene";
import { EvidenceSpotlightScene } from "./templates/EvidenceSpotlightScene";
import { ForensicPhoneUIScene } from "./templates/ForensicPhoneUIScene";
import { LedgerNetworkScene } from "./templates/LedgerNetworkScene";

const renderShotTemplate = (shot: Shot): React.ReactNode => {
  switch (shot.template) {
    case "CinematicMotionScene":
      return <CinematicMotionScene shot={shot} />;
    case "ForensicPhoneUIScene":
      return <ForensicPhoneUIScene shot={shot} />;
    case "LedgerNetworkScene":
      return <LedgerNetworkScene shot={shot} />;
    case "EvidenceSpotlightScene":
      return <EvidenceSpotlightScene shot={shot} />;
    default:
      return <CinematicMotionScene shot={shot} />;
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#070B12" }}>
      <Series>
        {shots.map((shot) => {
          const durationInFrames = Math.max(
            1,
            Math.ceil((shot.actual_duration_sec || 3.2) * 30)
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
