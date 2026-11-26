import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  NOIR_EASE,
  resolveAssetSrc,
  useParallaxMotion,
} from "../utils/motion";

export const CaseQuoteScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const {
    frame,
    durationInFrames,
    bgScale,
    midOffsetX,
    midOffsetY,
    fgOffsetX,
    fgOffsetY,
  } = useParallaxMotion(shot.camera_motion);

  const words = shot.narration.trim().split(/\s+/).filter(Boolean);
  const revealFraction = interpolate(
    frame,
    [0, Math.round(durationInFrames * 0.78)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );
  const visibleWordCount = Math.max(1, Math.ceil(revealFraction * words.length));

  const cardScale = interpolate(frame, [0, durationInFrames - 1], [1.01, 1.07], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const highlightTokens = shot.highlight_phrase
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  const bgSrc = resolveAssetSrc(shot.image_path);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Dark textured slate background */}
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale.toFixed(4)})`,
        }}
      >
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: 0.75,
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(30, 41, 59, 0.35) 0%, rgba(11, 14, 20, 0.92) 78%)",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Official redacted dossier + word-by-word reveal */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "90px 180px",
          transform: `translate3d(${midOffsetX.toFixed(2)}px, ${midOffsetY.toFixed(2)}px, 0) scale(${cardScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 1320,
            padding: "56px 64px",
            backgroundColor: "rgba(15, 20, 30, 0.88)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderLeft: "6px solid #EF4444",
            boxShadow: "0 28px 70px rgba(0, 0, 0, 0.75)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 34,
              paddingBottom: 18,
              borderBottom: "1px solid rgba(148, 163, 184, 0.2)",
              fontFamily: "monospace",
              fontSize: 20,
              letterSpacing: 3,
              color: "#94A3B8",
            }}
          >
            <span style={{ color: "#EF4444", fontWeight: 700 }}>
              CASE FILE // CLASSIFIED
            </span>
            <span
              style={{
                backgroundColor: "#020617",
                color: "#020617",
                padding: "2px 28px",
                userSelect: "none",
              }}
            >
              REDACTED
            </span>
          </div>

          <div
            style={{
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: 48,
              lineHeight: 1.48,
              fontWeight: 700,
              display: "flex",
              flexWrap: "wrap",
              gap: "0 16px",
            }}
          >
            {words.map((word, index) => {
              const isVisible = index < visibleWordCount;
              const normalized = word.toLowerCase().replace(/[^\w]/g, "");
              const isAccent =
                normalized.length > 0 && highlightTokens.includes(normalized);
              return (
                <span
                  key={`${index}-${word}`}
                  style={{
                    opacity: isVisible ? 1 : 0.08,
                    color: isAccent ? "#EF4444" : "#F8FAFC",
                    textShadow: isAccent
                      ? "0 0 18px rgba(239, 68, 68, 0.45)"
                      : "none",
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>

      {/* Layer 3: Foreground dust */}
      <DustParticlesLayer offsetX={fgOffsetX} offsetY={fgOffsetY} />
    </AbsoluteFill>
  );
};
