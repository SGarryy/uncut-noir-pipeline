import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  NOIR_EASE,
  deriveBgPath,
  resolveAssetSrc,
  useParallaxMotion,
} from "../utils/motion";

export const HumanCutoutScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const {
    frame,
    durationInFrames,
    timeSec,
    bgScale,
    midOffsetX,
    midOffsetY,
    fgOffsetX,
    fgOffsetY,
  } = useParallaxMotion(shot.camera_motion);

  const subjectScale = interpolate(frame, [0, durationInFrames - 1], [1.02, 1.1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const rotateY =
    interpolate(frame, [0, durationInFrames - 1], [-2, 2], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }) +
    Math.sin(timeSec * 1.1) * 0.45;

  const cutoutSrc = resolveAssetSrc(shot.image_path);
  const bgSrc = resolveAssetSrc(deriveBgPath(shot.image_path));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Blurred dark archival background */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${(midOffsetX * 0.3).toFixed(2)}px, ${(midOffsetY * 0.3).toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`,
        }}
      >
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.65) contrast(1.1)",
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              background:
                "radial-gradient(circle at 50% 35%, #1E293B 0%, #0B0E14 75%)",
            }}
          />
        )}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(245, 158, 11, 0.14) 0%, rgba(11, 14, 20, 0.85) 70%)",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Floating atmospheric dust particles */}
      <DustParticlesLayer offsetX={fgOffsetX * 0.55} offsetY={fgOffsetY * 0.55} />

      {/* Layer 3: Stylized human cutout with 3D perspective tilt & rim shadow */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          transform: `translate3d(${midOffsetX.toFixed(2)}px, ${midOffsetY.toFixed(2)}px, 0)`,
        }}
      >
        {cutoutSrc ? (
          <Img
            src={cutoutSrc}
            style={{
              height: "92%",
              width: "auto",
              maxWidth: "85%",
              objectFit: "contain",
              transform: `perspective(1000px) scale(${subjectScale.toFixed(4)}) rotateY(${rotateY.toFixed(2)}deg)`,
              filter:
                "drop-shadow(0 0 28px rgba(245, 158, 11, 0.32)) drop-shadow(0 18px 40px rgba(11, 14, 20, 0.9))",
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* Subtle bottom vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(to top, rgba(11, 14, 20, 0.82) 0%, rgba(11, 14, 20, 0) 32%)",
        }}
      />
    </AbsoluteFill>
  );
};
