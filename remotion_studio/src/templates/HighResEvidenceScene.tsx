import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  HudBadge,
  NOIR_EASE,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const HighResEvidenceScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, progress, driftX, driftY } = useNoirCamera(1.08, 4);
  const src = resolveAssetSrc(shot.media_path);

  const kbScale = interpolate(progress, [0, 1], [1.02, 1.09]);
  const kbPanX = interpolate(progress, [0, 1], [-18, 18]) + driftX;
  const kbPanY = interpolate(progress, [0, 1], [10, -10]) + driftY;

  const reticleScale = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.55)],
    [1.26, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );
  const scanY = interpolate(progress, [0, 1], [12, 88]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16", overflow: "hidden" }}>
      {/* Full-bleed 1920x1080 sharp evidence photo with multi-axis Ken Burns */}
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
              filter: "contrast(1.08) saturate(0.92) brightness(0.9)",
            }}
          />
        ) : null}
      </AbsoluteFill>

      {/* Subtle rack-focus edge vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 48%, rgba(9, 13, 22, 0) 42%, rgba(9, 13, 22, 0.78) 100%)",
        }}
      />

      {/* Animated crimson forensic scanline */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${scanY.toFixed(2)}%`,
          height: 2,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(239, 68, 68, 0.7) 50%, transparent 100%)",
          boxShadow: "0 0 18px rgba(239, 68, 68, 0.6)",
          pointerEvents: "none",
        }}
      />

      {/* Animated crimson corner highlight reticle */}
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
            width: 520,
            height: 340,
            transform: `scale(${reticleScale.toFixed(4)})`,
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
                width: 40,
                height: 40,
                ...corner,
              }}
            />
          ))}
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || `EVIDENCE // ${shot.subject_noun}`} />
    </AbsoluteFill>
  );
};
