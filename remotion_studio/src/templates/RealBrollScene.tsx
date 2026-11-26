import React from "react";
import { AbsoluteFill, Img, OffthreadVideo } from "remotion";
import type { Shot } from "../types";
import { HudBadge, resolveAssetSrc, useNoirCamera } from "../utils/motion";

export const RealBrollScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { scale, driftX, driftY } = useNoirCamera(1.06, 3);
  const src = resolveAssetSrc(shot.media_path);

  return (
    <AbsoluteFill style={{ backgroundColor: "#090D16", overflow: "hidden" }}>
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
              filter: "contrast(1.1) saturate(0.86) brightness(0.9)",
            }}
          />
        ) : src ? (
          <Img
            src={src}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "contrast(1.1) saturate(0.86) brightness(0.9)",
            }}
          />
        ) : null}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "radial-gradient(circle at 50% 50%, rgba(9, 13, 22, 0) 50%, rgba(9, 13, 22, 0.72) 100%)",
        }}
      />

      <HudBadge label={shot.hud_badge || shot.subject_noun} />
    </AbsoluteFill>
  );
};
