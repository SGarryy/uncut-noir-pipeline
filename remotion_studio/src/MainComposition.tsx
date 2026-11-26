import React from "react";
import { AbsoluteFill, Series } from "remotion";
import type { Shot, Storyboard } from "./types";
import { ArchivalHighlightScene } from "./templates/ArchivalHighlightScene";
import { CaseQuoteScene } from "./templates/CaseQuoteScene";
import { HumanCutoutScene } from "./templates/HumanCutoutScene";
import { MapRouteScene } from "./templates/MapRouteScene";

const renderShotTemplate = (shot: Shot): React.ReactNode => {
  switch (shot.template) {
    case "HumanCutoutScene":
      return <HumanCutoutScene shot={shot} />;
    case "ArchivalHighlightScene":
      return <ArchivalHighlightScene shot={shot} />;
    case "MapRouteScene":
      return <MapRouteScene shot={shot} />;
    case "CaseQuoteScene":
      return <CaseQuoteScene shot={shot} />;
    default:
      return <CaseQuoteScene shot={shot} />;
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14" }}>
      <Series>
        {shots.map((shot) => {
          const durationInFrames = Math.max(
            1,
            Math.ceil((shot.actual_duration_sec || 4.0) * 30)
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
