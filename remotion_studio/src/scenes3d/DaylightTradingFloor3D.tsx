import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { Character3D } from "./Character3D";
import { SKIN_TONES, createWoodFloorTexture } from "./materials";
import {
  Beveled3DScreen,
  DeskLamp,
  ErgonomicChair,
  GroundedWoodFloorAndTrim,
  LatheCoffeeMug,
  NightSkyline3D,
  PottedPlant,
  useDynamicCanvasTexture,
} from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [0.18, 1.18, 0.08],
    toPos: [1.85, 1.58, 1.98],
    fromTarget: [0.0, 1.13, -0.82],
    toTarget: [-0.15, 1.1, -0.45],
    fov: 40,
  },
  lateral_truck: {
    fromPos: [1.75, 1.56, 2.05],
    toPos: [4.65, 1.76, 2.75],
    fromTarget: [-0.15, 1.1, -0.45],
    toTarget: [1.95, 1.45, -1.95],
    fov: 43,
  },
  orbital_arc: {
    fromPos: [-2.1, 1.85, 2.4],
    toPos: [2.2, 1.72, 2.55],
    fromTarget: [0.0, 1.2, -0.6],
    toTarget: [0.2, 1.25, -0.8],
    fov: 44,
  },
  crane_drop: {
    fromPos: [5.4, 3.2, 5.1],
    toPos: [3.2, 1.75, 2.85],
    fromTarget: [0.1, 1.25, -1.6],
    toTarget: [0.25, 1.2, -1.2],
    fov: 46,
  },
  static_tripod: {
    fromPos: [2.35, 1.52, 2.35],
    toPos: [2.25, 1.52, 2.28],
    fromTarget: [0.15, 1.18, -0.8],
    toTarget: [0.15, 1.18, -0.8],
    fov: 42,
  },
};

function drawCenterLedgerScreen(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1024;
  const H = 576;
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, W, H);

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

  ctx.fillStyle = "#111a2e";
  ctx.fillRect(0, 0, W, 74);
  ctx.fillStyle = "#ef4444";
  ctx.fillRect(0, 72, W, 3);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px monospace";
  ctx.fillText("SOCIÉTÉ GÉNÉRALE // DELTA ONE", 32, 47);

  ctx.fillStyle = Math.floor(frame / 12) % 2 === 0 ? "#dc2626" : "#b91c1c";
  ctx.fillRect(720, 18, 272, 38);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px monospace";
  ctx.fillText("RISK LIMIT BREACH", 748, 44);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 26px monospace";
  ctx.fillText("EXPOSURE: €49,900,000,000", 34, 126);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.fillText("UNREALIZED P&L:", 34, 174);

  ctx.fillStyle = "#ef4444";
  ctx.font = "bold 62px monospace";
  ctx.fillText("-$4,900,000,000", 32, 240);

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
    const clampedY = Math.max(288, Math.min(522, 305 + prog * 185 + wave));
    const px = 58 + i * barStep;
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
  ctx.strokeStyle = "#fca5a5";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  points.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}

function drawWingScreen(
  ctx: CanvasRenderingContext2D,
  frame: number,
  side: "left" | "right"
): void {
  const W = 768;
  const H = 432;
  ctx.fillStyle = "#0a101d";
  ctx.fillRect(0, 0, W, H);
  if (side === "left") {
    ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    ctx.fillRect(24, 24, W - 48, 52);
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 24px monospace";
    ctx.fillText("DELTA ONE // HIDDEN POSITIONS", 42, 58);
    const rows = [
      ["EURO STOXX 50 FUT", "€29.1B", "#ef4444"],
      ["DAX 30 FRANKFURT", "€14.2B", "#ef4444"],
      ["FTSE 100 LONDON", "€6.6B", "#f59e0b"],
      ["FAKE HEDGE OFFSET", "-€49.9B", "#38bdf8"],
    ];
    rows.forEach(([label, val, col], idx) => {
      const y = 132 + idx * 66;
      ctx.fillStyle = "rgba(30, 41, 59, 0.75)";
      ctx.fillRect(24, y - 30, W - 48, 46);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "20px monospace";
      ctx.fillText(label, 40, y);
      ctx.fillStyle = col;
      ctx.font = "bold 22px monospace";
      ctx.fillText(val, 565, y);
    });
  } else {
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.fillRect(24, 24, W - 48, 52);
    ctx.fillStyle = "#f87171";
    ctx.font = "bold 24px monospace";
    ctx.fillText("PARIS DESK // LIVE INDICES", 42, 58);
    const tickers = [
      ["EURO STOXX 50", "-5.82%"],
      ["CAC 40 PARIS", "-6.14%"],
      ["DAX FRANKFURT", "-5.49%"],
      ["FTSE 100", "-4.21%"],
    ];
    tickers.forEach(([name, pct], idx) => {
      const y = 132 + idx * 66;
      const barW = 240 + Math.sin(frame * 0.15 + idx) * 26;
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
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(28, 24, 220, 44);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("PARIS FINANCE TV", 42, 54);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText("ROGUE TRADER EXPOSURE HITS €49.9B", 32, 134);
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 54px monospace";
  ctx.fillText("CAC-40  -6.14%   ▼", 32, 224);

  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(0, 412, W, 100);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px monospace";
  const msg =
    "BREAKING: PARIS TRADING DESK LOSSES SURPASS €4.9B   •   JAN 2008 EMERGENCY AUDIT   •   ";
  const scrollX = -((frame * 6) % 1320);
  ctx.fillText(msg + msg, scrollX, 474);
}

export const DaylightTradingFloor3D: React.FC<SetProps> = ({
  pose,
  cameraMove,
}) => {
  const frame = useCurrentFrame();
  const deskWoodTex = useMemo(
    () => createWoodFloorTexture("#a6784e", "#7c5432", 2, 1),
    []
  );
  const centerTex = useDynamicCanvasTexture(1024, 576, drawCenterLedgerScreen, frame);
  const leftTex = useDynamicCanvasTexture(
    768,
    432,
    (ctx, f) => drawWingScreen(ctx, f, "left"),
    frame
  );
  const rightTex = useDynamicCanvasTexture(
    768,
    432,
    (ctx, f) => drawWingScreen(ctx, f, "right"),
    frame
  );
  const tvTex = useDynamicCanvasTexture(1024, 512, drawWallNewsTV, frame);

  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#0b1322"]} />
      <fogExp2 attach="fog" args={["#0b1322", 0.022]} />

      <ambientLight intensity={0.62} color="#cbd5e1" />
      <hemisphereLight args={["#38bdf8", "#334155", 0.85]} />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={1.55}
        color="#e0f2fe"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <pointLight position={[-0.95, 1.32, -0.48]} intensity={3.5} color="#F59E0B" distance={7.5} castShadow />
      <pointLight position={[-3.35, 1.38, -1.85]} intensity={3.2} color="#F59E0B" distance={7.0} />
      <pointLight position={[0.0, 1.16, -0.35]} intensity={1.7} color="#ef4444" distance={4.2} />
      <pointLight position={[2.9, 2.8, -0.6]} intensity={3.1} color="#38BDF8" distance={9.0} />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#644a34"
        grainHex="#473220"
        aoCenters={[
          [0, -0.55, 1.5, 0.7],
          [-0.22, 0.42, 0.48, 0.48],
          [2.45, -1.55, 0.45, 0.45],
          [-3.35, -1.75, 1.2, 0.7],
        ]}
      />

      {/* Ceiling & Structural Beams + LED Panels */}
      <mesh position={[0, 4.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[22, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {[
        [-1.8, -1.4],
        [2.2, -1.4],
        [-1.8, 1.8],
        [2.2, 1.8],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, 4.24, lz]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.65, 0.6]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}

      {/* Back Wall + Window Mullions + Night Skyline */}
      <mesh position={[3.6, 2.2, -4.95]} receiveShadow>
        <boxGeometry args={[7.8, 4.4, 0.25]} />
        <meshStandardMaterial color="#1e293b" roughness={0.82} />
      </mesh>
      {[-6.2, -3.6, -1.0].map((wx) => (
        <mesh key={wx} position={[wx, 2.2, -4.95]} castShadow>
          <boxGeometry args={[0.18, 4.4, 0.32]} />
          <meshStandardMaterial color="#0f172a" metalness={0.45} roughness={0.45} />
        </mesh>
      ))}
      <NightSkyline3D />

      {/* Dual Wall-Mounted 3D News TVs */}
      {[1.55, 4.35].map((tvX, idx) => (
        <Beveled3DScreen
          key={idx}
          texture={tvTex}
          width={2.12}
          height={1.08}
          position={[tvX, 2.75, -4.76]}
        />
      ))}

      {/* Foreground Parallax Pillar & Plants */}
      <mesh position={[0.65, 2.15, 2.35]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 4.3, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.82} />
      </mesh>
      <PottedPlant position={[1.08, 0, 2.45]} scale={1.12} />
      <PottedPlant position={[-5.4, 0, -4.1]} scale={1.2} />

      {/* Glass Partition spaced cleanly >= 1.0 unit away from Coworker A */}
      <group position={[3.55, 0, -1.7]}>
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 0.12, 2.6]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        <mesh position={[0, 2.28, 0]} castShadow>
          <boxGeometry args={[0.08, 0.08, 2.6]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        {[-1.26, 0, 1.26].map((pz) => (
          <mesh key={pz} position={[0, 1.18, pz]} castShadow>
            <boxGeometry args={[0.07, 2.25, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.65} />
          </mesh>
        ))}
        <mesh position={[0, 1.18, 0]}>
          <boxGeometry args={[0.025, 2.16, 2.48]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.22} roughness={0.18} />
        </mesh>
      </group>

      {/* Coworker A on 3D Phone (1.1 units clear of partition at x=3.55) */}
      <Character3D
        pose="gesturing"
        benchmarkAction="phone_call"
        phaseOffset={0.45}
        position={[2.45, 0, -1.55]}
        rotationY={-0.38}
        seated={false}
        skinColor={SKIN_TONES.tan}
        suitColor="#334155"
        tieColor="#0284c7"
        hairColor="#5c3a21"
        hairStyle="parted"
      />

      {/* Filing Cabinets & Water Cooler */}
      {[4.15, 4.9].map((cx) => (
        <mesh key={cx} position={[cx, 0.72, -4.35]} castShadow receiveShadow>
          <boxGeometry args={[0.66, 1.44, 0.56]} />
          <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <group position={[5.68, 0, -4.2]}>
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[0.42, 1.04, 0.42]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.24, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.42, 16]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.72} />
        </mesh>
      </group>

      {/* Hero Triple-Monitor Workstation (Jérôme Kerviel) */}
      <group position={[0, 0, -0.58]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.7, 0.075, 1.04]} />
          <meshStandardMaterial map={deskWoodTex} roughness={0.58} />
        </mesh>
        {[-1.22, 1.22].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.08, 0.74, 0.88]} />
            <meshStandardMaterial color="#1e293b" metalness={0.45} />
          </mesh>
        ))}
        <DeskLamp position={[-1.08, 0.78, -0.22]} />
        <Beveled3DScreen texture={centerTex} width={0.92} height={0.51} position={[0, 1.14, -0.24]} withStand />
        <Beveled3DScreen
          texture={leftTex}
          width={0.73}
          height={0.42}
          position={[-0.92, 1.13, -0.07]}
          rotation={[0, 0.36, 0]}
          withStand
        />
        <Beveled3DScreen
          texture={rightTex}
          width={0.73}
          height={0.42}
          position={[0.92, 1.13, -0.07]}
          rotation={[0, -0.36, 0]}
          withStand
        />
        <mesh position={[-0.18, 0.79, 0.24]} castShadow>
          <boxGeometry args={[0.42, 0.024, 0.15]} />
          <meshStandardMaterial color="#334155" metalness={0.45} />
        </mesh>
        <LatheCoffeeMug position={[0.38, 0.78, 0.28]} color="#e2e8f0" />
        {[0, 0.025, 0.05].map((py, i) => (
          <mesh key={py} position={[0.68, 0.79 + py, 0.18]} rotation={[0, i * 0.15, 0]} castShadow>
            <boxGeometry args={[0.26, 0.02, 0.34]} />
            <meshStandardMaterial color={i === 1 ? "#fef3c7" : "#f1f5f9"} roughness={0.88} />
          </mesh>
        ))}
      </group>

      <ErgonomicChair position={[-0.22, 0, 0.42]} rotationY={Math.PI - 0.18} />
      <Character3D
        pose={pose}
        benchmarkAction={pose === "typing" ? "frantic_typing" : undefined}
        phaseOffset={0}
        position={[-0.22, 0, 0.42]}
        rotationY={Math.PI - 0.18}
        seated
        skinColor={SKIN_TONES.fair}
        suitColor="#1e293b"
        tieColor="#dc2626"
        hairColor="#1f1512"
        hairStyle="swoop"
      />

      {/* Coworker B Across Aisle with Open Binder & Coffee Mug */}
      <group position={[-3.35, 0, -1.75]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.07, 0.92]} />
          <meshStandardMaterial map={deskWoodTex} roughness={0.58} />
        </mesh>
        {[-0.92, 0.92].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.07, 0.74, 0.78]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}
        <Beveled3DScreen
          texture={rightTex}
          width={0.63}
          height={0.37}
          position={[0.35, 1.08, -0.16]}
          rotation={[0, -0.2, 0]}
          withStand
        />
        <ErgonomicChair position={[-0.1, 0, 0.68]} rotationY={Math.PI} />
        <Character3D
          pose="gesturing"
          benchmarkAction="coffee_mug"
          phaseOffset={1.8}
          position={[-0.1, 0, 0.68]}
          rotationY={Math.PI}
          seated
          skinColor={SKIN_TONES.warm}
          suitColor="#0f3d4c"
          tieColor="#f59e0b"
          hairColor="#9ca3af"
          hairStyle="slick_back"
        />
      </group>
    </>
  );
};
