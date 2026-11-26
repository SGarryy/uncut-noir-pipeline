import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const CinematicMotionScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { progress, scale, driftX, driftY } = useNoirCamera(1.07, 4.5);
  const src = resolveAssetSrc(shot.media_path);

  const midPanX = interpolate(progress, [0, 1], [-12, 12]) + driftX;
  const midPanY = interpolate(progress, [0, 1], [6, -6]) + driftY;
  const fgPanX = midPanX * 1.45;
  const fgPanY = midPanY * 1.45;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070B12", overflow: "hidden" }}>
      {src && shot.media_type === "video" ? (
        <AbsoluteFill
          style={{
            transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
          }}
        >
          <OffthreadVideo
            src={src}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "contrast(1.1) saturate(0.92) brightness(0.9)",
            }}
          />
        </AbsoluteFill>
      ) : (
        <>
          {/* Plane 1: Mid-ground sharp 2.5D subject plate */}
          <AbsoluteFill
            style={{
              transform: `translate3d(${midPanX.toFixed(2)}px, ${midPanY.toFixed(2)}px, 0) scale(${(scale * 1.01).toFixed(4)})`,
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

          {/* Plane 2: Differential-speed teal & crimson atmospheric light sweep */}
          <AbsoluteFill
            style={{
              pointerEvents: "none",
              transform: `translate3d(${fgPanX.toFixed(2)}px, ${fgPanY.toFixed(2)}px, 0) scale(1.12)`,
              background:
                "radial-gradient(circle at 28% 35%, rgba(20, 184, 166, 0.14) 0%, transparent 50%), radial-gradient(circle at 78% 70%, rgba(239, 68, 68, 0.14) 0%, transparent 52%)",
              mixBlendMode: "screen",
            }}
          />

          {/* Plane 3: Differential foreground bokeh/dust particles */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              transform: `translate3d(${(fgPanX * 0.6).toFixed(2)}px, ${(fgPanY * 0.6).toFixed(2)}px, 0)`,
            }}
          >
            <DustParticlesLayer />
          </div>
        </>
      )}

      {/* Edge depth vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 48%, rgba(7, 11, 18, 0) 45%, rgba(7, 11, 18, 0.78) 100%)",
        }}
      />

      <HudBadge label={shot.hud_badge || shot.subject_noun} />
    </AbsoluteFill>
  );
};
