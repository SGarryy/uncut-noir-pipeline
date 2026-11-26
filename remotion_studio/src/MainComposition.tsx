import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Series, useVideoConfig } from "remotion";
import { DaylightTradingFloor3D } from "./scenes3d/DaylightTradingFloor3D";
import { EuropeNetworkMap3D } from "./scenes3d/EuropeNetworkMap3D";
import { ExecutiveBoardroom3D } from "./scenes3d/ExecutiveBoardroom3D";
import { FederalCourtroom3D } from "./scenes3d/FederalCourtroom3D";
import { GlobalMarketTicker3D } from "./scenes3d/GlobalMarketTicker3D";
import { NewspaperHeadline3D } from "./scenes3d/NewspaperHeadline3D";
import { SecretBackroomTerminal3D } from "./scenes3d/SecretBackroomTerminal3D";
import type { Shot, Storyboard } from "./types";

export function computeBeatDurationsInFrames(shots: Shot[], fps = 30): number[] {
  let cumSec = 0;
  return shots.map((shot) => {
    const startFrame = Math.round(cumSec * fps);
    cumSec += shot.actual_duration_sec || 3.5;
    const endFrame = Math.round(cumSec * fps);
    return Math.max(1, endFrame - startFrame);
  });
}

const SceneRouter: React.FC<{ shot: Shot }> = ({ shot }) => {
  switch (shot.scene_set) {
    case "DaylightTradingFloor3D":
      return (
        <DaylightTradingFloor3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "SecretBackroomTerminal3D":
      return (
        <SecretBackroomTerminal3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "NewspaperHeadline3D":
      return (
        <NewspaperHeadline3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "EuropeNetworkMap3D":
      return (
        <EuropeNetworkMap3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "GlobalMarketTicker3D":
      return (
        <GlobalMarketTicker3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "ExecutiveBoardroom3D":
      return (
        <ExecutiveBoardroom3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
    case "FederalCourtroom3D":
      return (
        <FederalCourtroom3D
          pose={shot.character_pose}
          cameraMove={shot.camera_move}
        />
      );
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  const { width, height, fps } = useVideoConfig();
  const durations = computeBeatDurationsInFrames(shots, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1322" }}>
      <Series>
        {shots.map((shot, idx) => (
          <Series.Sequence
            key={shot.shot_id}
            durationInFrames={durations[idx] ?? 105}
          >
            <AbsoluteFill>
              <ThreeCanvas shadows width={width} height={height}>
                <SceneRouter shot={shot} />
              </ThreeCanvas>
            </AbsoluteFill>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
