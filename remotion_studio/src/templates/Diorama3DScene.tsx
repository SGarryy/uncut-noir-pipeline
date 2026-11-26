import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  NOIR_EASE,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const Diorama3DScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, driftX, driftY } = useNoirCamera(1.08, 4);
  const src = resolveAssetSrc(shot.media_path);

  const pushScale = interpolate(frame, [0, durationInFrames - 1], [1.0, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const rotateX = interpolate(frame, [0, durationInFrames - 1], [1.2, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `perspective(1100px) translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${pushScale.toFixed(4)}) rotateX(${rotateX.toFixed(2)}deg)`,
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
            "radial-gradient(circle at 50% 48%, rgba(11, 14, 20, 0) 48%, rgba(11, 14, 20, 0.72) 100%)",
        }}
      />

      <DustParticlesLayer />
      <HudBadge label={shot.hud_badge || `SCENE // ${shot.subject_noun}`} />
    </AbsoluteFill>
  );
};
