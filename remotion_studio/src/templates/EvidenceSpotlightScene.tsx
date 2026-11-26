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

export const EvidenceSpotlightScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, progress, driftX, driftY } = useNoirCamera(1.08, 3.5);
  const src = resolveAssetSrc(shot.media_path);

  const kbScale = interpolate(progress, [0, 1], [1.01, 1.08]);
  const kbPanX = interpolate(progress, [0, 1], [-14, 14]) + driftX;
  const kbPanY = interpolate(progress, [0, 1], [8, -8]) + driftY;

  const frameScale = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.55)],
    [1.22, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );
  const scanY = interpolate(progress, [0, 1], [16, 84]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#070B12", overflow: "hidden" }}>
      {/* Full-bleed dark visual plate */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${kbPanX.toFixed(2)}px, ${kbPanY.toFixed(2)}px, 0) scale(${kbScale.toFixed(4)})`,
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

      <DustParticlesLayer />

      {/* Horizontal forensic scanline sweep */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${scanY.toFixed(2)}%`,
          height: 2,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(45, 212, 191, 0.78) 50%, transparent 100%)",
          boxShadow: "0 0 18px rgba(45, 212, 191, 0.65)",
          pointerEvents: "none",
        }}
      />

      {/* Sharp illuminated inspection spotlight frame + corner brackets */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 780,
            height: 460,
            transform: `scale(${frameScale.toFixed(4)})`,
            boxShadow:
              "0 0 0 9999px rgba(6, 9, 15, 0.52), 0 0 38px rgba(45, 212, 191, 0.22)",
            borderRadius: 6,
          }}
        >
          {[
            { top: 0, left: 0, borderTop: "3px solid #EF4444", borderLeft: "3px solid #EF4444" },
            { top: 0, right: 0, borderTop: "3px solid #EF4444", borderRight: "3px solid #EF4444" },
            { bottom: 0, left: 0, borderBottom: "3px solid #EF4444", borderLeft: "3px solid #EF4444" },
            { bottom: 0, right: 0, borderBottom: "3px solid #EF4444", borderRight: "3px solid #EF4444" },
          ].map((corner, idx) => (
            <div
              key={idx}
              style={{
                position: "absolute",
                width: 44,
                height: 44,
                ...corner,
              }}
            />
          ))}
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || `SPOTLIGHT // ${shot.subject_noun}`} />
    </AbsoluteFill>
  );
};
