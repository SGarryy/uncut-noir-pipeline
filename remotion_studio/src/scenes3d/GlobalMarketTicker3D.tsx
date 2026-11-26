import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { Character3D } from "./Character3D";
import { SKIN_TONES, createMarbleGridTexture } from "./materials";
import { Beveled3DScreen, useDynamicCanvasTexture } from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [0.0, 1.48, 2.25],
    toPos: [0.35, 1.72, 4.35],
    fromTarget: [0.0, 1.55, -0.5],
    toTarget: [0.0, 1.5, -1.2],
    fov: 44,
  },
  lateral_truck: {
    fromPos: [-2.4, 1.68, 3.9],
    toPos: [2.4, 1.68, 3.9],
    fromTarget: [-0.4, 1.48, -1.2],
    toTarget: [0.4, 1.48, -1.2],
    fov: 44,
  },
  orbital_arc: {
    fromPos: [-2.6, 1.85, 3.4],
    toPos: [2.5, 1.65, 3.5],
    fromTarget: [0.0, 1.5, -1.0],
    toTarget: [0.0, 1.5, -1.0],
    fov: 45,
  },
  crane_drop: {
    fromPos: [0.4, 3.45, 4.65],
    toPos: [0.15, 1.58, 3.25],
    fromTarget: [0.0, 1.5, -1.2],
    toTarget: [0.0, 1.5, -0.8],
    fov: 45,
  },
  static_tripod: {
    fromPos: [0.25, 1.58, 3.65],
    toPos: [0.18, 1.56, 3.55],
    fromTarget: [0.0, 1.48, -0.8],
    toTarget: [0.0, 1.48, -0.8],
    fov: 44,
  },
};

function drawMarketCrashWall(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1280;
  const H = 576;
  ctx.fillStyle = "#10080d";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(239, 68, 68, 0.16)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  ctx.fillStyle = "#dc2626";
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px monospace";
  ctx.fillText("EMERGENCY LIQUIDATION // JAN 21-23, 2008", 36, 45);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 36px monospace";
  ctx.fillText("DAX -7.2%   //   EURO STOXX -6.4%", 36, 126);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 66px monospace";
  ctx.fillText("LIQUIDATION LOSS: -$7.2B", 36, 206);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(42, 260);
  for (let i = 0; i <= 18; i++) {
    const px = 42 + i * 65;
    const py = 260 + i * 14 + Math.cos(i * 1.4 + frame * 0.1) * 14;
    ctx.lineTo(px, Math.min(540, py));
  }
  ctx.stroke();
}

export const GlobalMarketTicker3D: React.FC<SetProps> = ({
  pose,
  cameraMove,
}) => {
  const frame = useCurrentFrame();
  const floorTex = useMemo(
    () => createMarbleGridTexture("#182232", "#334155", 8),
    []
  );
  const crashTex = useDynamicCanvasTexture(1280, 576, drawMarketCrashWall, frame);
  const keyframe = CAMERA_RIGS[cameraMove];
  const barHeights = [2.6, 2.35, 2.0, 1.65, 1.25, 0.85, 0.48, 0.25];

  return (
    <>
      <color attach="background" args={["#0b111c"]} />
      <fogExp2 attach="fog" args={["#0b111c", 0.022]} />

      <ambientLight intensity={0.55} color="#cbd5e1" />
      <hemisphereLight args={["#38bdf8", "#334155", 0.78]} />
      <directionalLight
        position={[4, 8, 5]}
        intensity={1.55}
        color="#ffe4e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <spotLight position={[-1.8, 4.6, 1.5]} angle={0.5} penumbra={0.45} intensity={5.5} color="#fde68a" castShadow />
      <pointLight position={[0, 3.2, -2.2]} intensity={3.2} color="#ef4444" distance={10} />
      <pointLight position={[-3.5, 3.0, 2.0]} intensity={2.4} color="#38bdf8" distance={9} />

      <CameraRig keyframe={keyframe} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial map={floorTex} roughness={0.38} metalness={0.22} />
      </mesh>

      {/* Raised Command Dais */}
      <mesh position={[0, 0.08, 0.25]} receiveShadow>
        <cylinderGeometry args={[2.9, 3.1, 0.16, 40]} />
        <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.165, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.68, 2.78, 48]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Massive 3D LED Ticker Crash Wall */}
      <Beveled3DScreen
        texture={crashTex}
        width={8.6}
        height={3.6}
        position={[0, 2.35, -3.95]}
        emissiveIntensity={0.92}
      />

      {/* Extruded 3D Plunging Red Chart Pillars */}
      {barHeights.map((baseH, idx) => {
        const animScale = 0.9 + Math.sin(frame * 0.1 + idx) * 0.08;
        const h = baseH * animScale;
        const bx = -3.6 + idx * 1.02;
        return (
          <mesh key={idx} position={[bx, h / 2, -2.5]} castShadow receiveShadow>
            <boxGeometry args={[0.54, h, 0.54]} />
            <meshStandardMaterial
              color={idx >= 4 ? "#ef4444" : "#38bdf8"}
              emissive={idx >= 4 ? "#991b1b" : "#0369a1"}
              emissiveIntensity={0.35}
              roughness={0.38}
            />
          </mesh>
        );
      })}

      {/* Overhead Stage Truss */}
      <mesh position={[0, 4.85, -0.8]}>
        <boxGeometry args={[10.5, 0.22, 0.28]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Two Shocked Floor Traders */}
      <Character3D
        pose={pose}
        phaseOffset={0.1}
        position={[-0.65, 0.16, 0.55]}
        rotationY={0.2}
        seated={false}
        skinColor={SKIN_TONES.fair}
        suitColor="#1e293b"
        tieColor="#ef4444"
        hairColor="#241914"
        hairStyle="swoop"
        expressionOverride="panicked"
      />
      <Character3D
        pose="panicked_hands_on_head"
        phaseOffset={1.25}
        position={[1.05, 0.16, 0.25]}
        rotationY={-0.32}
        seated={false}
        skinColor={SKIN_TONES.tan}
        suitColor="#334155"
        tieColor="#f59e0b"
        hairColor="#3d2619"
        hairStyle="parted"
        expressionOverride="shocked"
      />
    </>
  );
};
