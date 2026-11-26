import React from "react";
import { AbsoluteFill, Img, interpolate } from "remotion";
import type { Shot } from "../types";
import {
  DustParticlesLayer,
  HudBadge,
  NOIR_EASE,
  resolveAssetSrc,
  useNoirCamera,
} from "../utils/motion";

function formatAnimatedMetric(rawValue: string, progress: number): string {
  const match = rawValue.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
  if (!match) {
    return rawValue;
  }
  const [, prefix, numPart, suffix] = match;
  const hasCommas = numPart.includes(",");
  const decimals = numPart.includes(".") ? numPart.split(".")[1].length : 0;
  const target = parseFloat(numPart.replace(/,/g, ""));
  if (Number.isNaN(target)) {
    return rawValue;
  }
  const formatted = (target * progress).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: hasCommas,
  });
  return `${prefix}${formatted}${suffix}`;
}

const ARC_LENGTH = 980;

export const LedgerNetworkScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, scale, driftX, driftY } = useNoirCamera(1.06, 3.5);
  const bgSrc = resolveAssetSrc(shot.media_path);

  const ledger = shot.ledger_data ?? {
    from_label: "SOURCE NODE",
    to_label: "FEDERAL SERVER",
    metric_label: shot.subject_noun.toUpperCase(),
    metric_value: "100%",
  };

  const arcProgress = interpolate(
    frame,
    [2, Math.round(durationInFrames * 0.72)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const countProgress = interpolate(
    frame,
    [4, Math.round(durationInFrames * 0.76)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const pulse = 1 + ((Math.sin(frame / 6) + 1) * 0.5) * 0.75;
  const displayMetric = formatAnimatedMetric(ledger.metric_value, countProgress);

  return (
    <AbsoluteFill style={{ backgroundColor: "#070B12", overflow: "hidden" }}>
      {/* Atmospheric plate + Cold-Ledger grid */}
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})` }}>
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.34) saturate(0.75) contrast(1.15)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.35) 0%, rgba(7, 11, 18, 0.9) 80%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.22,
            backgroundImage:
              "linear-gradient(rgba(45, 212, 191, 0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(45, 212, 191, 0.16) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />
      </AbsoluteFill>

      <DustParticlesLayer />

      {/* Crimson/Cyan Bezier connection arcs + radar nodes */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0)`,
        }}
      >
        <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
          <defs>
            <filter id="v4-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Secondary cyan telemetry arc */}
          <path
            d="M 410 640 Q 960 760 1510 560"
            fill="none"
            stroke="rgba(45, 212, 191, 0.28)"
            strokeWidth={3}
            strokeDasharray="10 10"
            strokeDashoffset={ARC_LENGTH * (1 - arcProgress)}
          />

          {/* Primary crimson trajectory arc */}
          <path
            d="M 410 640 Q 960 220 1510 560"
            fill="none"
            stroke="rgba(239, 68, 68, 0.2)"
            strokeWidth={4}
          />
          <path
            d="M 410 640 Q 960 220 1510 560"
            fill="none"
            stroke="#EF4444"
            strokeWidth={6}
            strokeDasharray="18 10"
            strokeDashoffset={ARC_LENGTH * (1 - arcProgress)}
            filter="url(#v4-glow)"
          />

          {/* Source node */}
          <g transform="translate(410, 640)">
            <circle r={12} fill="#2DD4BF" filter="url(#v4-glow)" />
            <circle
              r={22 * pulse}
              fill="none"
              stroke="rgba(45, 212, 191, 0.55)"
              strokeWidth={2}
            />
            <rect
              x={-170}
              y={34}
              width={340}
              height={46}
              rx={6}
              fill="rgba(9, 13, 22, 0.9)"
              stroke="rgba(45, 212, 191, 0.55)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={63}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={19}
              fontWeight="bold"
              letterSpacing={1.8}
            >
              {ledger.from_label}
            </text>
          </g>

          {/* Target radar node */}
          <g transform="translate(1510, 560)">
            <circle
              r={32 * pulse}
              fill="none"
              stroke="#EF4444"
              strokeWidth={2.5}
              opacity={0.75}
            />
            <circle r={13} fill="#EF4444" filter="url(#v4-glow)" />
            <rect
              x={-185}
              y={38}
              width={370}
              height={46}
              rx={6}
              fill="rgba(9, 13, 22, 0.92)"
              stroke="rgba(239, 68, 68, 0.78)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={67}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={19}
              fontWeight="bold"
              letterSpacing={1.6}
            >
              {ledger.to_label}
            </text>
          </g>
        </svg>

        {/* High-contrast tabular counter */}
        <div
          style={{
            position: "absolute",
            top: 190,
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center",
            padding: "24px 48px",
            backgroundColor: "rgba(9, 13, 22, 0.84)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(239, 68, 68, 0.45)",
            borderRadius: 10,
            boxShadow: "0 22px 54px rgba(0, 0, 0, 0.78)",
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 18,
              letterSpacing: 3,
              color: "#2DD4BF",
              marginBottom: 8,
            }}
          >
            {ledger.metric_label}
          </div>
          <div
            style={{
              fontFamily: "monospace",
              fontVariantNumeric: "tabular-nums",
              fontSize: 74,
              fontWeight: 800,
              color: "#EF4444",
              textShadow: "0 0 28px rgba(239, 68, 68, 0.45)",
              lineHeight: 1.05,
            }}
          >
            {displayMetric}
          </div>
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || "TELEMETRY // LEDGER"} />
    </AbsoluteFill>
  );
};
