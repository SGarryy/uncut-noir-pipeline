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
  const current = target * progress;
  const formatted = current.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: hasCommas,
  });
  return `${prefix}${formatted}${suffix}`;
}

const ARC_LENGTH = 940;

export const LedgerTrailScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const { frame, durationInFrames, scale, driftX, driftY } = useNoirCamera(1.05, 4);
  const bgSrc = resolveAssetSrc(shot.media_path);

  const ledger = shot.ledger_data ?? {
    from_label: "SOURCE NETWORK",
    to_label: "CENTRAL SERVER",
    metric_label: shot.subject_noun.toUpperCase(),
    metric_value: "100%",
  };

  const arcProgress = interpolate(
    frame,
    [4, Math.round(durationInFrames * 0.7)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const countProgress = interpolate(
    frame,
    [6, Math.round(durationInFrames * 0.72)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const pulse = 1 + ((Math.sin(frame / 7) + 1) * 0.5) * 0.65;
  const displayMetric = formatAnimatedMetric(ledger.metric_value, countProgress);

  return (
    <AbsoluteFill style={{ backgroundColor: "#0B0E14", overflow: "hidden" }}>
      {/* Layer 1: Dark 3D server/map background + tactical grid */}
      <AbsoluteFill style={{ transform: `scale(${scale.toFixed(4)})` }}>
        {bgSrc ? (
          <Img
            src={bgSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: "brightness(0.38) saturate(0.75) contrast(1.15)",
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.4) 0%, rgba(11, 14, 20, 0.9) 82%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.2,
            backgroundImage:
              "linear-gradient(rgba(148, 163, 184, 0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.22) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Animated SVG trajectory arc + metric counter */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${driftX.toFixed(2)}px, ${driftY.toFixed(2)}px, 0)`,
        }}
      >
        <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%" }}>
          <defs>
            <filter id="ledger-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            d="M 410 610 Q 960 220 1510 540"
            fill="none"
            stroke="rgba(239, 68, 68, 0.2)"
            strokeWidth={4}
          />
          <path
            d="M 410 610 Q 960 220 1510 540"
            fill="none"
            stroke="#EF4444"
            strokeWidth={6}
            strokeDasharray="18 10"
            strokeDashoffset={ARC_LENGTH * (1 - arcProgress)}
            filter="url(#ledger-glow)"
          />

          {/* Origin node */}
          <g transform="translate(410, 610)">
            <circle r={13} fill="#F59E0B" />
            <circle r={26} fill="none" stroke="rgba(245, 158, 11, 0.55)" strokeWidth={2} />
            <rect
              x={-165}
              y={34}
              width={330}
              height={48}
              rx={6}
              fill="rgba(11, 14, 20, 0.9)"
              stroke="rgba(245, 158, 11, 0.65)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={65}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={20}
              fontWeight="bold"
              letterSpacing={1.8}
            >
              {ledger.from_label}
            </text>
          </g>

          {/* Target node */}
          <g transform="translate(1510, 540)">
            <circle
              r={34 * pulse}
              fill="none"
              stroke="#EF4444"
              strokeWidth={2.5}
              opacity={0.75}
            />
            <circle r={13} fill="#EF4444" filter="url(#ledger-glow)" />
            <rect
              x={-185}
              y={38}
              width={370}
              height={48}
              rx={6}
              fill="rgba(11, 14, 20, 0.92)"
              stroke="rgba(239, 68, 68, 0.8)"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={69}
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="monospace"
              fontSize={19}
              fontWeight="bold"
              letterSpacing={1.5}
            >
              {ledger.to_label}
            </text>
          </g>
        </svg>

        {/* Central Cold-Ledger Counter */}
        <div
          style={{
            position: "absolute",
            top: 190,
            left: "50%",
            transform: "translateX(-50%)",
            textAlign: "center",
            padding: "22px 44px",
            backgroundColor: "rgba(11, 14, 20, 0.84)",
            border: "1px solid rgba(239, 68, 68, 0.45)",
            borderRadius: 8,
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7)",
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 20,
              letterSpacing: 3,
              color: "#94A3B8",
              marginBottom: 8,
            }}
          >
            {ledger.metric_label}
          </div>
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 72,
              fontWeight: 800,
              color: "#EF4444",
              textShadow: "0 0 28px rgba(239, 68, 68, 0.45)",
            }}
          >
            {displayMetric}
          </div>
        </div>
      </AbsoluteFill>

      <DustParticlesLayer />
      <HudBadge label={shot.hud_badge || "LEDGER // DATA TRAIL"} />
    </AbsoluteFill>
  );
};
