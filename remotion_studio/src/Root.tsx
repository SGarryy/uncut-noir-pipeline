import React from "react";
import { Composition } from "remotion";
import defaultStoryboardJson from "../../cache/scripts/latest_storyboard.json";
import { MainComposition } from "./MainComposition";
import type { Storyboard } from "./types";

const defaultStoryboard = defaultStoryboardJson as unknown as Storyboard;

export const RemotionRoot: React.FC = () => {
  const shots = defaultStoryboard.shots ?? [];
  const totalFrames = Math.max(
    1,
    shots.reduce(
      (acc, shot) => acc + Math.ceil((shot.actual_duration_sec || 3.2) * 30),
      0
    )
  );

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
        const shotList = sb?.shots ?? [];
        const durationInFrames = Math.max(
          1,
          shotList.reduce(
            (acc, s) => acc + Math.ceil((s.actual_duration_sec || 3.2) * 30),
            0
          )
        );
        return {
          durationInFrames,
          fps: 30,
          width: 1920,
          height: 1080,
        };
      }}
    />
  );
};
