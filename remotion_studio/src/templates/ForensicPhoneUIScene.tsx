import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useVideoConfig } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const ForensicPhoneUIScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { fps } = useVideoConfig();
  const { frame, scale, driftX, driftY } = useNoirCamera(1.06, 4);
  const bgSrc = resolveAssetSrc(shot.media_path);

  const messages =
    shot.chat_messages && shot.chat_messages.length > 0
      ? shot.chat_messages
      : [
          {
            sender: "INTERCEPT_NODE",
            text: shot.subject_noun,
            incoming: true,
            timestamp: "02:14 UTC",
          },
        ];

  const typingDotPulse = (offset: number) =>
    0.35 + ((Math.sin(frame * 0.35 + offset) + 1) * 0.5) * 0.65;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070B12", overflow: "hidden" }}>
      {/* Atmospheric motion plate */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${(driftX * 0.4).toFixed(2)}px, ${(driftY * 0.4).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
        }}
      >
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "blur(5px) brightness(0.42) contrast(1.12)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.35) 0%, rgba(7, 11, 18, 0.88) 78%)",
          }}
        />
      </AbsoluteFill>

      <DustParticlesLayer />

      {/* Sleek glassmorphic dark-mode smartphone bezel */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0)`,
        }}
      >
        <div
          style={{
            width: 560,
            minHeight: 720,
            padding: 18,
            borderRadius: 46,
            background:
              "linear-gradient(145deg, rgba(51, 65, 85, 0.58) 0%, rgba(15, 23, 42, 0.85) 100%)",
            border: "1.5px solid rgba(148, 163, 184, 0.38)",
            boxShadow:
              "0 36px 90px rgba(0, 0, 0, 0.88), 0 0 42px rgba(20, 184, 166, 0.14)",
            transform: "perspective(1150px) rotateY(-5deg) rotateX(2deg)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              flex: 1,
              borderRadius: 34,
              backgroundColor: "rgba(9, 13, 22, 0.78)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgba(148, 163, 184, 0.16)",
              padding: "20px 24px 26px",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {/* Notch & carrier/encryption status bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontFamily: "monospace",
                fontSize: 13,
                letterSpacing: 1.5,
                color: "#94A3B8",
              }}
            >
              <span style={{ color: "#2DD4BF", fontWeight: 700 }}>
                ANOM // E2E
              </span>
              <div
                style={{
                  width: 110,
                  height: 18,
                  borderRadius: 12,
                  backgroundColor: "#020617",
                  border: "1px solid rgba(148, 163, 184, 0.22)",
                }}
              />
              <span style={{ color: "#EF4444", fontWeight: 700 }}>
                MIRRORED
              </span>
            </div>

            <div
              style={{
                borderBottom: "1px solid rgba(148, 163, 184, 0.16)",
                paddingBottom: 10,
                display: "flex",
                justifyContent: "space-between",
                fontFamily: "monospace",
                fontSize: 12,
                color: "#64748B",
                letterSpacing: 1.4,
              }}
            >
              <span>KEY EXCHANGE: VERIFIED</span>
              <span>TLS 1.3</span>
            </div>

            {/* Spring-animated chat bubbles */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 18,
              }}
            >
              {messages.map((msg, idx) => {
                const startFrame = idx * 14 + 3;
                const pop = spring({
                  frame: frame - startFrame,
                  fps,
                  config: { damping: 14, stiffness: 180, mass: 0.75 },
                });
                const slideY = (1 - pop) * 24;
                const ts = msg.timestamp || `02:1${4 + idx} UTC`;

                return (
                  <div
                    key={`${idx}-${msg.sender}`}
                    style={{
                      alignSelf: msg.incoming ? "flex-start" : "flex-end",
                      maxWidth: "86%",
                      opacity: pop,
                      transform: `translate3d(0, ${slideY.toFixed(2)}px, 0) scale(${(0.92 + 0.08 * pop).toFixed(4)})`,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: msg.incoming ? "flex-start" : "flex-end",
                        gap: 10,
                        fontFamily: "monospace",
                        fontSize: 12,
                        letterSpacing: 1.4,
                        color: msg.incoming ? "#2DD4BF" : "#FCA5A5",
                        marginBottom: 5,
                      }}
                    >
                      <span>{msg.sender}</span>
                      <span style={{ color: "#64748B" }}>{ts}</span>
                    </div>
                    <div
                      style={{
                        padding: "14px 18px",
                        borderRadius: msg.incoming
                          ? "16px 16px 16px 4px"
                          : "16px 16px 4px 16px",
                        backgroundColor: msg.incoming
                          ? "rgba(30, 41, 59, 0.88)"
                          : "rgba(185, 28, 28, 0.34)",
                        border: msg.incoming
                          ? "1px solid rgba(45, 212, 191, 0.35)"
                          : "1px solid rgba(239, 68, 68, 0.6)",
                        color: "#F8FAFC",
                        fontFamily: "sans-serif",
                        fontSize: 22,
                        lineHeight: 1.35,
                        fontWeight: 500,
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              {/* Subtle typing indicator dots */}
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  borderRadius: "14px 14px 14px 4px",
                  backgroundColor: "rgba(30, 41, 59, 0.65)",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  opacity: interpolate(frame, [20, 32], [0, 0.9], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {[0, 1.4, 2.8].map((offset, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      backgroundColor: "#2DD4BF",
                      opacity: typingDotPulse(offset),
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || "INTERCEPT // ENCRYPTED"} />
    </AbsoluteFill>
  );
};
