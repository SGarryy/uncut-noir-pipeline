import React from "react";
import { AbsoluteFill, Img, spring, useVideoConfig } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

export const EncryptedChatScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { fps } = useVideoConfig();
  const { frame, scale, driftX, driftY } = useNoirCamera(1.05, 4);
  const bgSrc = resolveAssetSrc(shot.media_path);

  const messages =
    shot.chat_messages && shot.chat_messages.length > 0
      ? shot.chat_messages
      : [
          {
            sender: "INTERCEPTED_NODE",
            text: shot.subject_noun,
            incoming: true,
          },
        ];

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Dark 3D background plate */}
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})` }}>
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.42) contrast(1.12)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.4) 0%, rgba(11, 14, 20, 0.88) 78%)",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: 3D-tilted smartphone bezel with spring-animated messages */}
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
            minHeight: 680,
            padding: 22,
            borderRadius: 44,
            background: "linear-gradient(145deg, #1E293B 0%, #090D16 100%)",
            border: "2px solid rgba(148, 163, 184, 0.32)",
            boxShadow:
              "0 36px 90px rgba(0, 0, 0, 0.85), -18px 18px 50px rgba(239, 68, 68, 0.12)",
            transform: "perspective(1100px) rotateY(-6deg) rotateX(2deg)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              flex: 1,
              borderRadius: 30,
              backgroundColor: "#0B0E14",
              border: "1px solid rgba(148, 163, 184, 0.16)",
              padding: "24px 22px",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            {/* Phone top bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid rgba(148, 163, 184, 0.18)",
                paddingBottom: 14,
                fontFamily: "monospace",
                fontSize: 15,
                letterSpacing: 1.8,
                color: "#94A3B8",
              }}
            >
              <span style={{ color: "#EF4444", fontWeight: 700 }}>
                ENCRYPTED // CHANNEL
              </span>
              <span>AES-256</span>
            </div>

            {/* Sequential spring chat bubbles */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 20,
              }}
            >
              {messages.map((msg, idx) => {
                const startFrame = idx * 14 + 4;
                const popProgress = spring({
                  frame: frame - startFrame,
                  fps,
                  config: { damping: 14, stiffness: 170, mass: 0.8 },
                });
                const translateY = (1 - popProgress) * 26;

                return (
                  <div
                    key={`${idx}-${msg.sender}`}
                    style={{
                      alignSelf: msg.incoming ? "flex-start" : "flex-end",
                      maxWidth: "84%",
                      opacity: popProgress,
                      transform: `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${(0.92 + 0.08 * popProgress).toFixed(4)})`,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: 13,
                        letterSpacing: 1.5,
                        color: msg.incoming ? "#94A3B8" : "#FCA5A5",
                        marginBottom: 6,
                        textAlign: msg.incoming ? "left" : "right",
                      }}
                    >
                      {msg.sender}
                    </div>
                    <div
                      style={{
                        padding: "16px 20px",
                        borderRadius: msg.incoming
                          ? "16px 16px 16px 4px"
                          : "16px 16px 4px 16px",
                        backgroundColor: msg.incoming
                          ? "#1E293B"
                          : "rgba(185, 28, 28, 0.36)",
                        border: msg.incoming
                          ? "1px solid rgba(148, 163, 184, 0.25)"
                          : "1px solid rgba(239, 68, 68, 0.65)",
                        color: "#F8FAFC",
                        fontFamily: "sans-serif",
                        fontSize: 24,
                        lineHeight: 1.38,
                        fontWeight: 500,
                      }}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AbsoluteFill>

      <DustParticlesLayer />
      <HudBadge label={shot.hud_badge || "INTERCEPT // LIVE LOG"} />
    </AbsoluteFill>
  );
};
