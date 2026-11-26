import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Character3D } from "./Character3D";
import { createWoodFloorTexture } from "./materials";

const CINEMA_EASE = Easing.bezier(0.25, 0.1, 0.25, 1.0);
const CRANE_EASE = Easing.bezier(0.22, 1, 0.36, 1);

function smoothStepRange(frame: number, start: number, end: number, easing = CINEMA_EASE): number {
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
}

/**
 * Multi-stage 240-frame cinema camera:
 *   0-80:   Dolly out from tight -$4.9B 3D screen to Jérôme's workstation
 *   80-165: Lateral truck right past foreground pillar/plant + orbital arc
 *   165-240: Crane up & wide pull-back revealing entire trading floor & night skyline
 */
const CinemaCameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera } = useThree();

  let px = 0;
  let py = 0;
  let pz = 0;
  let tx = 0;
  let ty = 0;
  let tz = 0;
  let fov = 40;

  if (frame <= 80) {
    const t = smoothStepRange(frame, 0, 80);
    // Keep frame 0..25 tight on the glowing center monitor, then pull smoothly past Jérôme
    const pullPhase = smoothStepRange(frame, 18, 80);
    px = interpolate(t, [0, 1], [0.06, 0.32]) + interpolate(pullPhase, [0, 1], [0, 1.53]);
    py = interpolate(t, [0, 1], [1.14, 1.2]) + interpolate(pullPhase, [0, 1], [0, 0.36]);
    pz = interpolate(t, [0, 1], [-0.12, 0.04]) + interpolate(pullPhase, [0, 1], [0, 1.94]);

    tx = interpolate(pullPhase, [0, 1], [0.0, -0.18]);
    ty = interpolate(pullPhase, [0, 1], [1.13, 1.08]);
    tz = interpolate(pullPhase, [0, 1], [-0.82, -0.45]);
    fov = interpolate(t, [0, 1], [38, 42]);
  } else if (frame <= 165) {
    const t = smoothStepRange(frame, 80, 165);
    px = interpolate(t, [0, 1], [1.85, 4.85]);
    py = interpolate(t, [0, 1], [1.56, 1.78]);
    pz = interpolate(t, [0, 1], [1.98, 2.75]) + Math.sin(t * Math.PI) * 0.25;

    tx = interpolate(t, [0, 1], [-0.18, 2.15]);
    ty = interpolate(t, [0, 1], [1.08, 1.48]);
    tz = interpolate(t, [0, 1], [-0.45, -2.05]);
    fov = interpolate(t, [0, 1], [42, 43]);
  } else {
    const t = smoothStepRange(frame, 165, 240, CRANE_EASE);
    px = interpolate(t, [0, 1], [4.85, 5.75]);
    py = interpolate(t, [0, 1], [1.78, 3.38]);
    pz = interpolate(t, [0, 1], [2.75, 5.55]);

    tx = interpolate(t, [0, 1], [2.15, -0.05]);
    ty = interpolate(t, [0, 1], [1.48, 1.28]);
    tz = interpolate(t, [0, 1], [-2.05, -1.75]);
    fov = interpolate(t, [0, 1], [43, 49]);
  }

  // Subtle organic cinema-head float
  const driftX = Math.sin(frame * 0.045) * 0.018;
  const driftY = Math.cos(frame * 0.038) * 0.012;

  camera.position.set(px + driftX, py + driftY, pz);
  camera.lookAt(tx, ty, tz);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  return null;
};

/** Persistent animated CanvasTexture hook for zero-allocation deterministic updates */
function useDynamicScreenTexture(
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D, frame: number) => void,
  frame: number
): THREE.CanvasTexture {
  const bundle = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { canvas, ctx, tex };
  }, [width, height]);

  drawFn(bundle.ctx, frame);
  bundle.tex.needsUpdate = true;
  return bundle.tex;
}

function drawCenterLedgerScreen(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1024;
  const H = 576;
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, W, H);

  // Grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.10)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Top Header Strip
  ctx.fillStyle = "#111a2e";
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(0, 72, W, 3);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px monospace";
  ctx.fillText("SOCIÉTÉ GÉNÉRALE // DELTA ONE", 32, 47);

  // Blinking Margin Breach Pill
  ctx.fillStyle = Math.floor(frame / 12) % 2 === 0 ? "#dc2626" : "#b91c1c";
  ctx.fillRect(720, 18, 272, 38);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px monospace";
  ctx.fillText("RISK LIMIT BREACH", 748, 44);

  // Exposure & Unrealized P&L
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 26px monospace";
  ctx.fillText("EXPOSURE: €49,900,000,000", 34, 126);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.fillText("UNREALIZED P&L:", 34, 174);

  ctx.fillStyle = "#ef4444";
  ctx.font = "bold 62px monospace";
  ctx.fillText("-$4,900,000,000", 32, 240);

  // Animated Candlestick / Drop Chart Area
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(32, 268, 960, 272);
  ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 268, 960, 272);

  const count = 24;
  const barStep = 910 / count;
  const points: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const prog = i / (count - 1);
    const wave = Math.sin(i * 1.15 + frame * 0.08) * 18;
    const baseY = 305 + prog * 185 + wave;
    const px = 58 + i * barStep;
    const clampedY = Math.max(288, Math.min(522, baseY));
    points.push([px, clampedY]);

    const candleH = 18 + ((i * 13) % 26);
    const isGreen = i < 5 || (i % 6 === 0 && i < 15);
    ctx.strokeStyle = isGreen ? "#22c55e" : "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, clampedY - candleH * 0.7);
    ctx.lineTo(px, clampedY + candleH * 0.8);
    ctx.stroke();

    ctx.fillStyle = isGreen ? "#22c55e" : "#ef4444";
    ctx.fillRect(px - 8, clampedY - candleH * 0.35, 16, candleH * 0.7);
  }

  // Glowing trendline overlay
  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  points.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawWingMonitorScreen(
  ctx: CanvasRenderingContext2D,
  frame: number,
  side: "left" | "right"
): void {
  const W = 768;
  const H = 432;
  ctx.fillStyle = "#0a101d";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  if (side === "left") {
    ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    ctx.fillRect(24, 24, W - 48, 52);
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 24px monospace";
    ctx.fillText("OVERRIDE // FAKE HEDGE LOG", 42, 58);

    const rows = [
      ["FICTIVE_COUNTERPARTY_04", "-€1.40B", "#ef4444"],
      ["CANCELLED_FUTURE_AXA", "-€1.85B", "#ef4444"],
      ["BACKOFFICE_BYPASS_KEY", "AUTH_OK", "#f59e0b"],
      ["UNHEDGED_DAX_SHORT", "-€1.65B", "#ef4444"],
      ["AUDIT_FLAG_SUPPRESSED", "HIDDEN", "#38bdf8"],
    ];
    rows.forEach(([label, val, col], idx) => {
      const y = 124 + idx * 54;
      ctx.fillStyle = "rgba(30, 41, 59, 0.7)";
      ctx.fillRect(24, y - 28, W - 48, 42);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "19px monospace";
      ctx.fillText(label, 40, y);
      ctx.fillStyle = col;
      ctx.font = "bold 20px monospace";
      ctx.fillText(val, 560, y);
    });
  } else {
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.fillRect(24, 24, W - 48, 52);
    ctx.fillStyle = "#f87171";
    ctx.font = "bold 24px monospace";
    ctx.fillText("MARGIN CALL // EUROPEAN INDICES", 42, 58);

    const tickers = [
      ["EURO STOXX 50", "-5.82%"],
      ["CAC 40 PARIS", "-6.14%"],
      ["DAX FRANKFURT", "-5.49%"],
      ["FTSE 100", "-4.21%"],
    ];
    tickers.forEach(([name, pct], idx) => {
      const y = 128 + idx * 66;
      const barW = 240 + Math.sin(frame * 0.15 + idx) * 28;
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 20px monospace";
      ctx.fillText(name, 34, y);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(280, y - 20, barW, 24);
      ctx.fillStyle = "#fca5a5";
      ctx.fillText(pct, 610, y);
    });
  }
}

function drawWallNewsTV(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1024;
  const H = 512;
  ctx.fillStyle = "#0b1324";
  ctx.fillRect(0, 0, W, H);

  // Header badge
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(28, 24, 210, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("PARIS FINANCE TV", 40, 54);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 22px monospace";
  ctx.fillText("LIVE EXCHANGE FEED  •  ALERT LEVEL 5", 262, 54);

  // Big Headline + Plunge Sparkline
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText("ROGUE TRADER EXPOSURE HITS €49.9B", 32, 134);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 56px monospace";
  ctx.fillText("CAC-40  -6.14%   ▼", 32, 224);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(560, 175);
  for (let i = 0; i <= 14; i++) {
    const x = 560 + i * 30;
    const y = 175 + i * 11 + Math.sin(i * 1.3 + frame * 0.12) * 10;
    ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Scrolling Ticker Strip at bottom
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(0, 412, W, 100);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px monospace";
  const tickerText =
    "BREAKING: PARIS TRADING DESK LOSSES SURPASS €4.9B   •   EMERGENCY LIQUIDATION UNDERWAY   •   ";
  const scrollX = -((frame * 6) % 1350);
  ctx.fillText(tickerText + tickerText, scrollX, 474);
}

function createNightBuildingWindowTex(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#09101d";
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 20; y < 490; y += 22) {
    for (let x = 16; x < 236; x += 26) {
      const n = Math.abs(Math.sin(seed * 73.1 + x * 11.7 + y * 5.3));
      if (n > 0.36) {
        ctx.fillStyle =
          n > 0.86 ? "#fbbf24" : n > 0.65 ? "#38bdf8" : "#cbd5e1";
        ctx.fillRect(x, y, 14, 10);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ErgonomicChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* 5-star caster base */}
    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.04, 0.32, 0.08, 5]} />
      <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
    </mesh>
    {/* Gas lift cylinder */}
    <mesh position={[0, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
      <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
    </mesh>
    {/* Padded Seat Cushion */}
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.56, 0.08, 0.54]} />
      <meshStandardMaterial color="#1e293b" roughness={0.85} />
    </mesh>
    {/* Curved Lumbar Backrest */}
    <mesh position={[0, 0.88, -0.24]} rotation={[-0.08, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.52, 0.72, 0.08]} />
      <meshStandardMaterial color="#0f172a" roughness={0.85} />
    </mesh>
    {/* Armrests */}
    {[-0.29, 0.29].map((ax) => (
      <group key={ax} position={[ax, 0.64, 0.02]}>
        <mesh position={[0, -0.07, 0]} castShadow>
          <boxGeometry args={[0.04, 0.16, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.07, 0.035, 0.28]} />
          <meshStandardMaterial color="#0f172a" roughness={0.75} />
        </mesh>
      </group>
    ))}
  </group>
);

const PottedPlant: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.24, 0.18, 0.56, 16]} />
      <meshStandardMaterial color="#b45309" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.21, 0.21, 0.04, 16]} />
      <meshStandardMaterial color="#3f2718" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.72, 0]} castShadow>
      <cylinderGeometry args={[0.03, 0.04, 0.42, 8]} />
      <meshStandardMaterial color="#5c3d28" roughness={0.85} />
    </mesh>
    {[
      [0, 1.05, 0, 0.34],
      [-0.18, 0.92, 0.12, 0.24],
      [0.18, 0.95, -0.1, 0.25],
      [0.05, 1.24, 0.05, 0.22],
    ].map(([lx, ly, lz, r], idx) => (
      <mesh key={idx} position={[lx, ly, lz]} castShadow receiveShadow>
        <dodecahedronGeometry args={[r, 1]} />
        <meshStandardMaterial color={idx % 2 === 0 ? "#15803d" : "#166534"} roughness={0.82} />
      </mesh>
    ))}
  </group>
);

const DeskLamp: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.095, 0.115, 0.045, 16]} />
      <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0.04, 0.25, 0]} rotation={[0, 0, -0.22]} castShadow>
      <cylinderGeometry args={[0.016, 0.016, 0.46, 10]} />
      <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0.15, 0.46, 0.03]} rotation={[0.25, 0, -0.58]} castShadow>
      <coneGeometry args={[0.12, 0.16, 18]} />
      <meshStandardMaterial color="#d97706" roughness={0.42} metalness={0.25} />
    </mesh>
    {/* Warm glowing bulb */}
    <mesh position={[0.19, 0.41, 0.04]}>
      <sphereGeometry args={[0.038, 12, 10]} />
      <meshBasicMaterial color="#fde68a" />
    </mesh>
  </group>
);

const MechanicalKeyboard: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.42, 0.024, 0.15]} />
      <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.4} />
    </mesh>
    {/* Keycap bank */}
    <mesh position={[0, 0.016, 0]} castShadow>
      <boxGeometry args={[0.38, 0.012, 0.12]} />
      <meshStandardMaterial color="#0f172a" roughness={0.7} />
    </mesh>
    {/* Mouse beside keyboard */}
    <mesh position={[0.3, 0.006, 0.01]} scale={[0.85, 0.55, 1.35]} castShadow>
      <sphereGeometry args={[0.042, 12, 10]} />
      <meshStandardMaterial color="#1e293b" roughness={0.5} />
    </mesh>
  </group>
);

const HeroTradingRoomScene: React.FC = () => {
  const frame = useCurrentFrame();

  const floorTex = useMemo(
    () => createWoodFloorTexture("#644a34", "#473220", 8, 8),
    []
  );
  const deskWoodTex = useMemo(
    () => createWoodFloorTexture("#a6784e", "#7c5432", 2, 1),
    []
  );

  const centerLedgerTex = useDynamicScreenTexture(
    1024,
    576,
    drawCenterLedgerScreen,
    frame
  );
  const leftWingTex = useDynamicScreenTexture(
    768,
    432,
    (ctx, f) => drawWingMonitorScreen(ctx, f, "left"),
    frame
  );
  const rightWingTex = useDynamicScreenTexture(
    768,
    432,
    (ctx, f) => drawWingMonitorScreen(ctx, f, "right"),
    frame
  );
  const newsTvTex = useDynamicScreenTexture(1024, 512, drawWallNewsTV, frame);

  const buildingTextures = useMemo(
    () => [1, 2, 3, 4].map((s) => createNightBuildingWindowTex(s)),
    []
  );

  const deskMugGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.046, 0.1),
      new THREE.Vector2(0.039, 0.1),
      new THREE.Vector2(0.038, 0.015),
      new THREE.Vector2(0.0, 0.015),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  const skylineBuildings = useMemo(
    () => [
      { x: -7.8, z: -9.5, w: 2.2, h: 10.5, d: 2.2, t: 0 },
      { x: -5.0, z: -11.2, w: 2.6, h: 13.5, d: 2.6, t: 1 },
      { x: -2.2, z: -9.8, w: 2.0, h: 9.2, d: 2.0, t: 2 },
      { x: 0.4, z: -12.0, w: 2.8, h: 15.0, d: 2.6, t: 3 },
      { x: 3.4, z: -10.4, w: 2.3, h: 11.4, d: 2.2, t: 0 },
      { x: -9.5, z: -5.5, w: 2.4, h: 11.0, d: 2.4, t: 2 },
      { x: -9.8, z: -1.5, w: 2.2, h: 9.5, d: 2.2, t: 1 },
    ],
    []
  );

  return (
    <>
      <color attach="background" args={["#0b1322"]} />
      <fogExp2 attach="fog" args={["#0b1322", 0.024]} />

      {/* Cool Slate-Blue Studio Fill + Rim + Warm Tungsten Practicals */}
      <ambientLight intensity={0.62} color="#cbd5e1" />
      <hemisphereLight args={["#38bdf8", "#334155", 0.85]} />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={1.55}
        color="#e0f2fe"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />

      {/* Warm Tungsten Desk Lamp Lights (#F59E0B) */}
      <pointLight
        position={[-0.95, 1.32, -0.48]}
        intensity={3.6}
        color="#F59E0B"
        distance={7.5}
        castShadow
      />
      <pointLight
        position={[-3.35, 1.38, -1.85]}
        intensity={3.4}
        color="#F59E0B"
        distance={7.0}
      />
      {/* Emissive Center Monitor Glow onto Jérôme & Desk */}
      <pointLight
        position={[0.0, 1.16, -0.35]}
        intensity={1.8}
        color="#ef4444"
        distance={4.2}
      />
      {/* Cool Overhead Studio Panel & Partition Rim Light */}
      <pointLight
        position={[2.9, 2.8, -0.6]}
        intensity={3.2}
        color="#38BDF8"
        distance={9.0}
      />
      <pointLight
        position={[4.8, 3.1, -2.5]}
        intensity={2.4}
        color="#bae6fd"
        distance={8.5}
      />

      <CinemaCameraRig />

      {/* Matte Wood Trading Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <meshStandardMaterial map={floorTex} roughness={0.72} metalness={0.05} />
      </mesh>

      {/* Ceiling & Structural Beams + Glowing LED Panels */}
      <mesh position={[0, 4.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {[-3.0, 0.2, 3.4].map((bz) => (
        <mesh key={bz} position={[0, 4.18, bz]} castShadow>
          <boxGeometry args={[18, 0.28, 0.34]} />
          <meshStandardMaterial color="#0f172a" roughness={0.65} />
        </mesh>
      ))}
      {[
        [-1.8, -1.4],
        [2.2, -1.4],
        [-1.8, 1.8],
        [2.2, 1.8],
      ].map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 4.26, lz]}>
          <mesh>
            <boxGeometry args={[1.8, 0.06, 0.72]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, -0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 0.6]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </group>
      ))}

      {/* Back Architectural Wall (Right Section holds Wall TVs; Left Section is Recessed Glass Window) */}
      <mesh position={[3.6, 2.2, -4.95]} receiveShadow>
        <boxGeometry args={[7.8, 4.4, 0.25]} />
        <meshStandardMaterial color="#1e293b" roughness={0.82} />
      </mesh>

      {/* Recessed Floor-to-Ceiling Window Mullions (Back-Left z=-4.95 & Left Wall x=-6.4) */}
      {[-6.2, -3.6, -1.0].map((wx) => (
        <mesh key={wx} position={[wx, 2.2, -4.95]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 4.4, 0.32]} />
          <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[-3.6, 0.32, -4.95]} receiveShadow>
        <boxGeometry args={[6.2, 0.64, 0.36]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} />
      </mesh>
      {[-4.2, -1.5, 1.2, 3.8].map((wz) => (
        <mesh key={wz} position={[-6.4, 2.2, wz]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 4.4, 0.18]} />
          <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.45} />
        </mesh>
      ))}

      {/* True 3D Lit Night City Skyline Outside Windows */}
      {skylineBuildings.map((b, idx) => (
        <mesh
          key={idx}
          position={[b.x, b.h / 2 - 2.0, b.z]}
        >
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            map={buildingTextures[b.t]}
            emissive="#ffffff"
            emissiveMap={buildingTextures[b.t]}
            emissiveIntensity={0.65}
            roughness={0.6}
          />
        </mesh>
      ))}

      {/* Dual Wall-Mounted 3D News TVs (True 3D Perspective Scrolling Ticker) */}
      {[1.55, 4.35].map((tvX, idx) => (
        <group key={idx} position={[tvX, 2.75, -4.76]}>
          {/* Brushed aluminum bezel */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.28, 1.24, 0.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.056]}>
            <planeGeometry args={[2.12, 1.08]} />
            <meshStandardMaterial
              map={newsTvTex}
              emissive="#ffffff"
              emissiveMap={newsTvTex}
              emissiveIntensity={0.88}
              roughness={0.92}
              metalness={0.0}
            />
          </mesh>
        </group>
      ))}

      {/* Foreground Architectural Parallax Pillar & Potted Plant (swept smoothly in truck + frames far-left in crane) */}
      <group position={[0.65, 0, 2.35]}>
        <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 4.3, 0.42]} />
          <meshStandardMaterial color="#334155" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.24, 0.48]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
      </group>
      <PottedPlant position={[1.08, 0, 2.45]} scale={1.15} />
      <PottedPlant position={[-5.4, 0, -4.1]} scale={1.25} />

      {/* Mid-Ground Glass Partition & Coworker A Pacing on 3D Phone */}
      <group position={[3.35, 0, -1.7]}>
        {/* Aluminum base & upright frame */}
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.12, 2.6]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.28, 0]} castShadow>
          <boxGeometry args={[0.08, 0.08, 2.6]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
        {[-1.26, 0, 1.26].map((pz) => (
          <mesh key={pz} position={[0, 1.18, pz]} castShadow>
            <boxGeometry args={[0.07, 2.25, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
          </mesh>
        ))}
        {/* Frosted glass panels */}
        <mesh position={[0, 1.18, 0]}>
          <boxGeometry args={[0.025, 2.16, 2.48]} />
          <meshStandardMaterial
            color="#93c5fd"
            transparent
            opacity={0.22}
            roughness={0.18}
            metalness={0.15}
          />
        </mesh>
      </group>

      {/* Character 2 (Mid-ground Coworker A): Standing beside partition on 3D phone */}
      <Character3D
        pose="gesturing"
        benchmarkAction="phone_call"
        phaseOffset={0.35}
        position={[2.55, 0, -1.55]}
        rotationY={-0.38}
        seated={false}
        suitColor="#334155"
        tieColor="#0284c7"
        hairColor="#6b4423"
        hairStyle="parted"
        inkOutline={false}
        roughnessScale={1.08}
      />

      {/* Background Filing Cabinets & Water Cooler (Back-Right) */}
      {[4.15, 4.9].map((cx) => (
        <group key={cx} position={[cx, 0, -4.35]}>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.66, 1.44, 0.56]} />
            <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.5} />
          </mesh>
          {[0.3, 0.65, 1.0, 1.32].map((dy) => (
            <mesh key={dy} position={[0, dy, 0.29]}>
              <boxGeometry args={[0.52, 0.04, 0.02]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Water Cooler */}
      <group position={[5.68, 0, -4.2]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 1.04, 0.42]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.42, 16]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.7} roughness={0.2} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* FOREGROUND HERO WORKSTATION (Jérôme Kerviel + Triple-Monitor Rig) */}
      {/* ================================================================= */}
      <group position={[0, 0, -0.58]}>
        {/* Tactile Wood-Grain Workstation Desk */}
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.7, 0.075, 1.04]} />
          <meshStandardMaterial map={deskWoodTex} roughness={0.58} />
        </mesh>
        {[-1.22, 1.22].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.74, 0.88]} />
            <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
          </mesh>
        ))}

        {/* Warm Tungsten Desk Lamp */}
        <DeskLamp position={[-1.08, 0.78, -0.22]} />

        {/* Center Beveled 3D Monitor (SOCIÉTÉ GÉNÉRALE // -$4,900,000,000) */}
        <group position={[0, 1.14, -0.24]}>
          <mesh position={[0, -0.24, -0.04]} castShadow>
            <cylinderGeometry args={[0.032, 0.045, 0.28, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.02, 0.2]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
          </mesh>
          {/* Aluminum bezel housing */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.98, 0.56, 0.048]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.32} />
          </mesh>
          {/* True 3D matte-emissive screen surface facing +Z (zero glare hotspot) */}
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.92, 0.51]} />
            <meshStandardMaterial
              map={centerLedgerTex}
              emissive="#ffffff"
              emissiveMap={centerLedgerTex}
              emissiveIntensity={0.95}
              roughness={0.94}
              metalness={0.0}
            />
          </mesh>
        </group>

        {/* Left Wing Monitor */}
        <group position={[-0.92, 1.13, -0.07]} rotation={[0, 0.36, 0]}>
          <mesh position={[0, -0.24, -0.04]} castShadow>
            <cylinderGeometry args={[0.028, 0.04, 0.26, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.47, 0.045]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.73, 0.42]} />
            <meshStandardMaterial
              map={leftWingTex}
              emissive="#ffffff"
              emissiveMap={leftWingTex}
              emissiveIntensity={0.88}
              roughness={0.94}
              metalness={0.0}
            />
          </mesh>
        </group>

        {/* Right Wing Monitor */}
        <group position={[0.92, 1.13, -0.07]} rotation={[0, -0.36, 0]}>
          <mesh position={[0, -0.24, -0.04]} castShadow>
            <cylinderGeometry args={[0.028, 0.04, 0.26, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 0.47, 0.045]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[0.73, 0.42]} />
            <meshStandardMaterial
              map={rightWingTex}
              emissive="#ffffff"
              emissiveMap={rightWingTex}
              emissiveIntensity={0.88}
              roughness={0.94}
              metalness={0.0}
            />
          </mesh>
        </group>

        {/* Mechanical Keyboard & Mouse */}
        <MechanicalKeyboard position={[-0.18, 0.79, 0.24]} />

        {/* Stacked Paper Folders + 3D Lathe Coffee Mug */}
        <group position={[0.68, 0.78, 0.18]}>
          {[0, 0.024, 0.048].map((py, idx) => (
            <mesh
              key={py}
              position={[0, py + 0.01, 0]}
              rotation={[0, idx * 0.14 - 0.1, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.26, 0.02, 0.34]} />
              <meshStandardMaterial
                color={idx === 1 ? "#fef3c7" : "#f1f5f9"}
                roughness={0.88}
              />
            </mesh>
          ))}
        </group>
        <group position={[0.38, 0.78, 0.28]}>
          <mesh geometry={deskMugGeo} castShadow receiveShadow>
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
          </mesh>
          <mesh position={[0.046, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <torusGeometry args={[0.024, 0.007, 8, 14, Math.PI]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
          </mesh>
        </group>
      </group>

      {/* Hero Ergonomic Chair + Character 1 (Jérôme Kerviel) */}
      <ErgonomicChair position={[-0.22, 0, 0.42]} rotationY={Math.PI - 0.18} />
      <Character3D
        pose="typing"
        benchmarkAction="frantic_typing"
        phaseOffset={0.0}
        position={[-0.22, 0, 0.42]}
        rotationY={Math.PI - 0.18}
        seated
        suitColor="#1e293b"
        tieColor="#dc2626"
        hairColor="#1f1512"
        hairStyle="swoop"
        inkOutline={false}
        roughnessScale={1.08}
      />

      {/* ================================================================= */}
      {/* BACKGROUND WORKSTATION ACROSS AISLE (Coworker B w/ Binder & Mug)  */}
      {/* ================================================================= */}
      <group position={[-3.35, 0, -1.75]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.07, 0.92]} />
          <meshStandardMaterial map={deskWoodTex} roughness={0.58} />
        </mesh>
        {[-0.92, 0.92].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.07, 0.74, 0.78]} />
            <meshStandardMaterial color="#1e293b" metalness={0.45} />
          </mesh>
        ))}
        <DeskLamp position={[-0.78, 0.78, -0.18]} />

        {/* Desk Monitor */}
        <mesh position={[0.35, 1.08, -0.18]} rotation={[0, -0.2, 0]} castShadow>
          <boxGeometry args={[0.68, 0.42, 0.04]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
        <mesh position={[0.35, 1.08, -0.158]} rotation={[0, -0.2, 0]}>
          <planeGeometry args={[0.63, 0.37]} />
          <meshStandardMaterial
            map={rightWingTex}
            emissive="#ffffff"
            emissiveMap={rightWingTex}
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* Open Physical 3D Binder on Desk */}
        <group position={[-0.22, 0.79, 0.18]}>
          <mesh position={[-0.12, 0.015, 0]} rotation={[0, 0, 0.08]} castShadow>
            <boxGeometry args={[0.22, 0.025, 0.3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
          <mesh position={[0.12, 0.015, 0]} rotation={[0, 0, -0.08]} castShadow>
            <boxGeometry args={[0.22, 0.025, 0.3]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.04, 0.02, 0.31]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.6} />
          </mesh>
        </group>

        <ErgonomicChair position={[-0.1, 0, 0.68]} rotationY={Math.PI} />
        <Character3D
          pose="gesturing"
          benchmarkAction="coffee_mug"
          phaseOffset={1.7}
          position={[-0.1, 0, 0.68]}
          rotationY={Math.PI}
          seated
          suitColor="#0f3d4c"
          tieColor="#f59e0b"
          hairColor="#9ca3af"
          hairStyle="slick_back"
          inkOutline={false}
          roughnessScale={1.08}
        />
      </group>
    </>
  );
};

export const CinemaBenchmark3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1322" }}>
      <ThreeCanvas shadows width={width} height={height}>
        <HeroTradingRoomScene />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
