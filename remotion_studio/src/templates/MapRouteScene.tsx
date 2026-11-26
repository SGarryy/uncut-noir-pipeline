import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  NOIR_EASE,
  resolveAssetSrc,
  useParallaxMotion,
} from "../utils/motion";

const PATH_LENGTH = 960;

export const MapRouteScene: React.FC<{ shot: Shot }> = ({ shot }) => {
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

  const drawProgress = interpolate(
    frame,
    [Math.round(durationInFrames * 0.08), Math.round(durationInFrames * 0.72)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const midScale = interpolate(frame, [0, durationInFrames - 1], [1.02, 1.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const pulseScale = 1 + ((Math.sin(timeSec * 4.2) + 1) * 0.5) * 0.75;
  const pulseOpacity = 0.8 - ((Math.sin(timeSec * 4.2) + 1) * 0.5) * 0.65;

  const mapSrc = resolveAssetSrc(shot.image_path);
  const fromLabel = (shot.map_from || "ORIGIN").toUpperCase();
  const toLabel = (shot.map_to || "TARGET").toUpperCase();

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Dark desaturated map background + tactical grid */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${(midOffsetX * 0.35).toFixed(2)}px, ${(midOffsetY * 0.35).toFixed(2)}px, 0) scale(${bgScale.toFixed(4)})`,
        }}
      >
        {mapSrc ? (
          <Img
            src={mapSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "grayscale(85%) brightness(0.42) contrast(1.2)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 55% 48%, rgba(15, 23, 42, 0.45) 0%, rgba(11, 14, 20, 0.88) 80%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.22,
            backgroundImage:
              "linear-gradient(rgba(148, 163, 184, 0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.25) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Animated SVG dashed crimson trajectory & pulsing target ring */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${midOffsetX.toFixed(2)}px, ${midOffsetY.toFixed(2)}px, 0) scale(${midScale.toFixed(4)})`,
        }}
      >
        <svg
          viewBox="0 0 1920 1080"
          style={{ width: "100%", height: "100%", overflow: "visible" }}
        >
          <defs>
            <filter id="crimson-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle static guide line */}
          <path
            d="M 460 660 Q 960 280 1460 440"
            fill="none"
            stroke="rgba(239, 68, 68, 0.2)"
            strokeWidth={3}
          />

          {/* Animated glowing dashed trajectory */}
          <path
            d="M 460 660 Q 960 280 1460 440"
            fill="none"
            stroke="#EF4444"
            strokeWidth={6}
            strokeDasharray="18 12"
            strokeDashoffset={PATH_LENGTH * (1 - drawProgress)}
            filter="url(#crimson-glow)"
          />

          {/* Origin city pin */}
          <g transform="translate(460, 660)">
            <circle r={12} fill="#F59E0B" />
            <circle
              r={24}
              fill="none"
              stroke="rgba(245, 158, 11, 0.55)"
              strokeWidth={2}
            />
            <rect
              x={-110}
              y={30}
              width={220}
              height={42}
              rx={4}
              fill="rgba(11, 14, 20, 0.86)"
              stroke="rgba(245, 158, 11, 0.65)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={57}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={20}
              fontWeight="bold"
              letterSpacing={2}
            >
              {fromLabel}
            </text>
          </g>

          {/* Destination city pin + pulsing radar target ring */}
          <g transform="translate(1460, 440)">
            <circle
              r={36 * pulseScale}
              fill="none"
              stroke="#EF4444"
              strokeWidth={2.5}
              opacity={pulseOpacity}
            />
            <circle
              r={22}
              fill="none"
              stroke="rgba(239, 68, 68, 0.7)"
              strokeWidth={2}
            />
            <circle r={11} fill="#EF4444" filter="url(#crimson-glow)" />
            <rect
              x={-115}
              y={36}
              width={230}
              height={42}
              rx={4}
              fill="rgba(11, 14, 20, 0.88)"
              stroke="rgba(239, 68, 68, 0.8)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={63}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={20}
              fontWeight="bold"
              letterSpacing={2}
            >
              {toLabel}
            </text>
          </g>
        </svg>
      </AbsoluteFill>

      {/* Layer 3: Foreground dust */}
      <DustParticlesLayer offsetX={fgOffsetX} offsetY={fgOffsetY} />
    </AbsoluteFill>
  );
};
