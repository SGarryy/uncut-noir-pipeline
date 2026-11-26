import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  HudBadge,
  NOIR_EASE,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const Diorama3DScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, progress, driftX, driftY } = useNoirCamera(1.09, 4);
  const src = resolveAssetSrc(shot.media_path);

  const kbScale = interpolate(progress, [0, 1], [1.01, 1.09]);
  const kbPanX = interpolate(progress, [0, 1], [14, -14]) + driftX;
  const kbPanY = interpolate(progress, [0, 1], [-8, 8]) + driftY;
  const rotateX = interpolate(frame, [0, durationInFrames - 1], [1.1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `perspective(1200px) translate3d(${kbPanX.toFixed(2)}px, ${kbPanY.toFixed(2)}px, 0) scale(${kbScale.toFixed(4)}) rotateX(${rotateX.toFixed(2)}deg)`,
        }}
      >
        {src ? (
          <Img
            src={src}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "contrast(1.08) brightness(0.92)",
            }}
          />
        ) : null}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 48%, rgba(9, 13, 22, 0) 46%, rgba(9, 13, 22, 0.76) 100%)",
        }}
      />

      <HudBadge label={shot.hud_badge || shot.subject_noun} />
    </AbsoluteFill>
  );
};
