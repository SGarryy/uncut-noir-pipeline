import React from "react";
import { Composition } from "remotion";
import defaultStoryboardJson from "../../cache/scripts/latest_storyboard.json";
import { computeBeatDurationsInFrames, MainComposition } from "./MainComposition";
import type { Storyboard } from "./types";

const defaultStoryboard = defaultStoryboardJson as unknown as Storyboard;

function sumFrames(sb: Storyboard, fps = 30): number {
  const durations = computeBeatDurationsInFrames(sb?.shots ?? [], fps);
  return Math.max(
    1,
    durations.reduce((acc, d) => acc + d, 0)
  );
}

export const RemotionRoot: React.FC = () => {
  const totalFrames = sumFrames(defaultStoryboard, 30);

  return (
    <Composition
      id="MainComposition"
      component={MainComposition as unknown as React.FC<Record<string, unknown>>}
      durationInFrames={totalFrames}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={defaultStoryboard as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const sb = props as unknown as Storyboard;
        return {
          durationInFrames: sumFrames(sb, 30),
          fps: 30,
          width: 1920,
          height: 1080,
        };
      }}
    />
  );
};
