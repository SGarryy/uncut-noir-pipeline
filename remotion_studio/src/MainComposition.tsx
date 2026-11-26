import React from "react";
import { AbsoluteFill } from "remotion";
import { TradingFloor3DWorld } from "./templates/TradingFloor3DWorld";
import type { Storyboard } from "./types";

export const MainComposition: React.FC<Storyboard> = ({ shots = [] }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#070B14" }}>
      {shots.length > 0 ? <TradingFloor3DWorld shots={shots} /> : null}
    </AbsoluteFill>
  );
};
