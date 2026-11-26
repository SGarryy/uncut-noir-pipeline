import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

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

export function useNoirCamera(maxScale = 1.05, driftPx = 4) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const safeDuration = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDuration - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const scale = interpolate(progress, [0, 1], [1.0, maxScale]);
  const driftX = Math.sin(frame / 18) * driftPx;
  const driftY = Math.cos(frame / 22) * (driftPx * 0.75);

  return { frame, durationInFrames: safeDuration, progress, scale, driftX, driftY };
}

export const HudBadge: React.FC<{ label?: string }> = ({ label }) => {
  const frame = useCurrentFrame();
  if (!label || !label.trim()) {
    return null;
  }
  const opacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });
  const slideX = interpolate(frame, [0, 12], [-18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 44,
        left: 54,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 18px",
        backgroundColor: "rgba(11, 14, 20, 0.82)",
        border: "1px solid rgba(239, 68, 68, 0.55)",
        borderLeft: "4px solid #EF4444",
        borderRadius: 4,
        boxShadow: "0 10px 28px rgba(0, 0, 0, 0.55)",
        opacity,
        transform: `translate3d(${slideX.toFixed(2)}px, 0, 0)`,
        zIndex: 20,
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          backgroundColor: "#EF4444",
          boxShadow: "0 0 10px #EF4444",
        }}
      />
      <span
        style={{
          fontFamily: "monospace",
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 2.2,
          color: "#F8FAFC",
          textTransform: "uppercase",
        }}
      >
        {label}
      </span>
    </div>
  );
};

const DUST_PARTICLES = Array.from({ length: 20 }, (_, idx) => ({
  id: idx,
  xPct: (idx * 41 + 11) % 100,
  yPct: (idx * 59 + 5) % 100,
  size: 2 + (idx % 3),
  speedX: ((idx % 5) - 2) * 8,
  speedY: -10 - (idx % 5) * 4,
  phase: idx * 0.7,
}));

export const DustParticlesLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const safeDuration = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDuration - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });
  const timeSec = frame / fps;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.22 }}>
      {DUST_PARTICLES.map((p) => {
        const dx = p.speedX * progress + Math.sin(timeSec * 1.2 + p.phase) * 7;
        const dy = p.speedY * progress + Math.cos(timeSec * 0.9 + p.phase) * 5;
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
              boxShadow: "0 0 6px rgba(248, 250, 252, 0.5)",
              transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
