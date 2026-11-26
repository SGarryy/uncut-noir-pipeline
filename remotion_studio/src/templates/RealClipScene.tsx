import React from "react";
import { AbsoluteFill, Img, OffthreadVideo } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const RealClipScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { scale, driftX, driftY } = useNoirCamera(1.05, 3);
  const src = resolveAssetSrc(shot.media_path);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
        }}
      >
        {src && shot.media_type === "video" ? (
          <OffthreadVideo
            src={src}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "contrast(1.12) saturate(0.84) brightness(0.88)",
            }}
          />
        ) : src ? (
          <Img
            src={src}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "contrast(1.12) saturate(0.84) brightness(0.88)",
            }}
          />
        ) : null}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 50%, rgba(11, 14, 20, 0) 45%, rgba(11, 14, 20, 0.72) 100%)",
        }}
      />

      <DustParticlesLayer />
      <HudBadge label={shot.hud_badge || `ARCHIVE // ${shot.subject_noun}`} />
    </AbsoluteFill>
  );
};
