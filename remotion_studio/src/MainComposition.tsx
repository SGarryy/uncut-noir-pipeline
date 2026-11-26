import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Series, useVideoConfig } from "remotion";
import { DaylightTradingFloor3D } from "./scenes3d/DaylightTradingFloor3D";
import { ExecutiveBoardroom3D } from "./scenes3d/ExecutiveBoardroom3D";
import { FederalCourtroom3D } from "./scenes3d/FederalCourtroom3D";
import { GlobalMarketTicker3D } from "./scenes3d/GlobalMarketTicker3D";
import { SecretBackroomTerminal3D } from "./scenes3d/SecretBackroomTerminal3D";
import type { Shot, Storyboard } from "./types";
import { HudBadge } from "./utils/motion";

export function computeBeatDurationsInFrames(shots: Shot[], fps = 30): number[] {
  let cumSec = 0;
  return shots.map((shot) => {
    const startFrame = Math.round(cumSec * fps);
    cumSec += shot.actual_duration_sec || 3.2;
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
          cameraPreset={shot.camera_preset}
        />
      );
    case "SecretBackroomTerminal3D":
      return (
        <SecretBackroomTerminal3D
          pose={shot.character_pose}
          cameraPreset={shot.camera_preset}
        />
      );
    case "GlobalMarketTicker3D":
      return (
        <GlobalMarketTicker3D
          pose={shot.character_pose}
          cameraPreset={shot.camera_preset}
        />
      );
    case "ExecutiveBoardroom3D":
      return (
        <ExecutiveBoardroom3D
          pose={shot.character_pose}
          cameraPreset={shot.camera_preset}
        />
      );
    case "FederalCourtroom3D":
      return (
        <FederalCourtroom3D
          pose={shot.character_pose}
          cameraPreset={shot.camera_preset}
        />
      );
  }
};

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  const { width, height, fps } = useVideoConfig();
  const durations = computeBeatDurationsInFrames(shots, fps);

  return (
    <AbsoluteFill style={{ backgroundColor: "#1e293b" }}>
      <Series>
        {shots.map((shot, idx) => (
          <Series.Sequence
            key={shot.shot_id}
            durationInFrames={durations[idx] ?? 96}
          >
            <AbsoluteFill>
              <ThreeCanvas shadows width={width} height={height}>
                <SceneRouter shot={shot} />
              </ThreeCanvas>
              <HudBadge label={shot.hud_metric} />
            </AbsoluteFill>
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
