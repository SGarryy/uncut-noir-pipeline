import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  NOIR_EASE,
  resolveAssetSrc,
  useParallaxMotion,
} from "../utils/motion";

const renderHighlightedText = (
  narration: string,
  highlightPhrase: string,
  wipePercent: number
) => {
  const phrase = highlightPhrase.trim();
  if (!phrase) {
    return <span>{narration}</span>;
  }
  const idx = narration.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) {
    return <span>{narration}</span>;
  }

  const before = narration.slice(0, idx);
  const match = narration.slice(idx, idx + phrase.length);
  const after = narration.slice(idx + phrase.length);

  return (
    <>
      <span>{before}</span>
      <span
        style={{
          position: "relative",
          display: "inline-block",
          padding: "2px 8px",
          color: "#F8FAFC",
          fontWeight: 700,
        }}
      >
        <span
          style={{
            position: "absolute",
            left: 0,
            top: 2,
            bottom: 2,
            width: `${wipePercent.toFixed(2)}%`,
            background:
              "linear-gradient(90deg, rgba(220, 38, 38, 0.45) 0%, rgba(245, 158, 11, 0.38) 100%)",
            borderRadius: 4,
            zIndex: 0,
          }}
        />
        <span style={{ position: "relative", zIndex: 1 }}>{match}</span>
      </span>
      <span>{after}</span>
    </>
  );
};

export const ArchivalHighlightScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const {
    frame,
    durationInFrames,
    bgScale,
    midOffsetX,
    midOffsetY,
    fgOffsetX,
    fgOffsetY,
  } = useParallaxMotion(shot.camera_motion);

  const cardScale = interpolate(frame, [0, durationInFrames - 1], [1.0, 1.07], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const wipePercent = interpolate(
    frame,
    [Math.round(durationInFrames * 0.14), Math.round(durationInFrames * 0.62)],
    [0, 100],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const docSrc = resolveAssetSrc(shot.image_path);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Dark slate desk & overhead spotlight */}
      <AbsoluteFill
        style={{
          transform: `scale(${bgScale.toFixed(4)})`,
          background:
            "radial-gradient(circle at 50% 45%, #1E2430 0%, #0B0E14 72%)",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            opacity: 0.12,
            backgroundImage:
              "linear-gradient(rgba(148, 163, 184, 0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.2) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Tilted forensic document/photo card with animated crimson highlighter */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          padding: "80px 140px",
          transform: `translate3d(${midOffsetX.toFixed(2)}px, ${midOffsetY.toFixed(2)}px, 0) scale(${cardScale.toFixed(4)}) rotateZ(-1.5deg)`,
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 1380,
            backgroundColor: "#111622",
            border: "1px solid rgba(148, 163, 184, 0.26)",
            borderRadius: 10,
            boxShadow:
              "0 30px 70px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(255, 255, 255, 0.04)",
            overflow: "hidden",
            display: "grid",
            gridTemplateColumns: docSrc ? "1.05fr 1fr" : "1fr",
          }}
        >
          {docSrc ? (
            <div
              style={{
                position: "relative",
                minHeight: 540,
                backgroundColor: "#090C12",
                borderRight: "1px solid rgba(148, 163, 184, 0.18)",
              }}
            >
              <Img
                src={docSrc}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  filter: "contrast(1.08) saturate(0.75)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: 24,
                  left: 24,
                  padding: "6px 14px",
                  border: "2px solid rgba(239, 68, 68, 0.8)",
                  color: "#EF4444",
                  fontFamily: "monospace",
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: 3,
                  backgroundColor: "rgba(11, 14, 20, 0.75)",
                }}
              >
                EVIDENCE // #{String(shot.shot_id).padStart(2, "0")}
              </div>
            </div>
          ) : null}

          <div
            style={{
              padding: "48px 52px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 24,
              background:
                "linear-gradient(135deg, rgba(24, 30, 44, 0.96) 0%, rgba(13, 17, 26, 0.98) 100%)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid rgba(148, 163, 184, 0.22)",
                paddingBottom: 14,
                fontFamily: "monospace",
                fontSize: 16,
                letterSpacing: 2.5,
                color: "#94A3B8",
              }}
            >
              <span>FORENSIC ARCHIVE EXCERPT</span>
              <span style={{ color: "#F59E0B" }}>VERIFIED</span>
            </div>

            <div
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: 38,
                lineHeight: 1.48,
                color: "#E2E8F0",
              }}
            >
              {renderHighlightedText(
                shot.narration,
                shot.highlight_phrase,
                wipePercent
              )}
            </div>

            <div
              style={{
                marginTop: 8,
                fontFamily: "monospace",
                fontSize: 15,
                color: "#64748B",
                letterSpacing: 1.5,
              }}
            >
              KEY PHRASE: {shot.highlight_phrase.toUpperCase()}
            </div>
          </div>
        </div>
      </AbsoluteFill>

      {/* Layer 3: Foreground dust */}
      <DustParticlesLayer offsetX={fgOffsetX} offsetY={fgOffsetY} />
    </AbsoluteFill>
  );
};
