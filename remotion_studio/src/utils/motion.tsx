import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { CameraMotion } from "../types";

export const NOIR_EASE = Easing.bezier(0.16, 1, 0.3, 1);

export function resolveAssetSrc(assetPath: string): string {
  if (!assetPath) {
    return "";
  }
  if (
    assetPath.startsWith("http://") ||
    assetPath.startsWith("https://") ||
    assetPath.startsWith("data:")
  ) {
    return assetPath;
  }
  const normalized = assetPath.replace(/\\/g, "/").replace(/^\/+/, "");
  return staticFile(normalized);
}

export function deriveBgPath(cutoutPath: string): string {
  if (!cutoutPath) {
    return "";
  }
  if (cutoutPath.endsWith("_cutout.png")) {
    return cutoutPath.replace(/_cutout\.png$/, "_bg.png");
  }
  return cutoutPath;
}

export function useParallaxMotion(cameraMotion: CameraMotion) {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const safeDuration = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDuration - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const timeSec = frame / fps;
  const sinDriftX = Math.sin(timeSec * 0.9) * 8;
  const sinDriftY = Math.cos(timeSec * 0.7) * 5;

  const bgScale =
    cameraMotion === "pull_out"
      ? interpolate(progress, [0, 1], [1.04, 1.0])
      : interpolate(progress, [0, 1], [1.0, 1.04]);

  const midOffsetX =
    cameraMotion === "drift_right"
      ? interpolate(progress, [0, 1], [-18, 18]) + sinDriftX
      : cameraMotion === "tilt_left"
        ? interpolate(progress, [0, 1], [14, -14]) + sinDriftX
        : sinDriftX;

  const midOffsetY = sinDriftY;

  return {
    frame,
    durationInFrames: safeDuration,
    progress,
    timeSec,
    bgScale,
    midOffsetX,
    midOffsetY,
    fgOffsetX: midOffsetX * 1.45,
    fgOffsetY: midOffsetY * 1.45,
  };
}

const DUST_PARTICLES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  xPct: (idx * 37 + 13) % 100,
  yPct: (idx * 53 + 7) % 100,
  size: 2 + (idx % 4),
  speedX: ((idx % 5) - 2) * 10,
  speedY: -12 - (idx % 6) * 4,
  phase: idx * 0.65,
}));

export const DustParticlesLayer: React.FC<{
  offsetX?: number;
  offsetY?: number;
}> = ({ offsetX = 0, offsetY = 0 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const safeDuration = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDuration - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });
  const timeSec = frame / fps;
  const fgScale = interpolate(progress, [0, 1], [1.12, 1.18]);

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: 0.25,
        transform: `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0) scale(${fgScale.toFixed(4)})`,
      }}
    >
      {DUST_PARTICLES.map((p) => {
        const dx = p.speedX * progress + Math.sin(timeSec * 1.1 + p.phase) * 9;
        const dy = p.speedY * progress + Math.cos(timeSec * 0.8 + p.phase) * 7;
        return (
          <div
            key={p.id}
            style={{
              position: "absolute",
              left: `${p.xPct}%`,
              top: `${p.yPct}%`,
              width: p.size,
              height: p.size,
              borderRadius: "50%",
              backgroundColor: p.id % 3 === 0 ? "#F59E0B" : "#E2E8F0",
              boxShadow: "0 0 8px rgba(248, 250, 252, 0.55)",
              transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
