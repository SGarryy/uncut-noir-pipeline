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

export const EvidenceFocusScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, scale, driftX, driftY } = useNoirCamera(1.06, 4);
  const src = resolveAssetSrc(shot.media_path);

  const reticleScale = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.55)],
    [1.32, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );
  const reticleOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Blurred dark forensic desk background */}
      <AbsoluteFill style={{ transform: `scale(${(scale * 1.02).toFixed(4)})` }}>
        {src ? (
          <Img
            src={src}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "blur(24px) brightness(0.32) saturate(0.7)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(30, 41, 59, 0.25) 0%, rgba(11, 14, 20, 0.88) 78%)",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Framed tilted real evidence photo + animated crimson reticle */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateZ(-1.4deg)`,
        }}
      >
        <div
          style={{
            position: "relative",
            width: 1120,
            height: 680,
            padding: 16,
            backgroundColor: "#111622",
            border: "1px solid rgba(148, 163, 184, 0.35)",
            boxShadow: "0 30px 75px rgba(0, 0, 0, 0.82)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {src ? (
            <Img
              src={src}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter: "contrast(1.08) saturate(0.9)",
              }}
            />
          ) : null}

          {/* Crimson target bracket reticle */}
          <div
            style={{
              position: "absolute",
              width: 360,
              height: 260,
              opacity: reticleOpacity,
              transform: `scale(${reticleScale.toFixed(4)})`,
              pointerEvents: "none",
              boxShadow: "0 0 28px rgba(239, 68, 68, 0.22)",
            }}
          >
            {[
              { top: 0, left: 0, borderTop: "4px solid #EF4444", borderLeft: "4px solid #EF4444" },
              { top: 0, right: 0, borderTop: "4px solid #EF4444", borderRight: "4px solid #EF4444" },
              { bottom: 0, left: 0, borderBottom: "4px solid #EF4444", borderLeft: "4px solid #EF4444" },
              { bottom: 0, right: 0, borderBottom: "4px solid #EF4444", borderRight: "4px solid #EF4444" },
            ].map((corner, idx) => (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  width: 38,
                  height: 38,
                  ...corner,
                }}
              />
            ))}
          </div>
        </div>
      </AbsoluteFill>

      <DustParticlesLayer />
      <HudBadge label={shot.hud_badge || `EVIDENCE // ${shot.subject_noun}`} />
    </AbsoluteFill>
  );
};
