import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { Character3D } from "./Character3D";
import { SKIN_TONES, createWoodFloorTexture } from "./materials";
import {
  Beveled3DScreen,
  ErgonomicChair,
  GroundedWoodFloorAndTrim,
  LatheCoffeeMug,
  NightSkyline3D,
  useDynamicCanvasTexture,
} from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [0.4, 1.55, 2.25],
    toPos: [2.35, 1.88, 3.95],
    fromTarget: [-0.2, 1.25, 0.0],
    toTarget: [-0.45, 1.32, -0.35],
    fov: 43,
  },
  lateral_truck: {
    fromPos: [-1.45, 1.72, 3.25],
    toPos: [2.25, 1.78, 3.35],
    fromTarget: [-0.3, 1.3, -0.2],
    toTarget: [-0.1, 1.35, -0.4],
    fov: 44,
  },
  orbital_arc: {
    fromPos: [2.95, 2.05, 3.65],
    toPos: [0.65, 1.68, 2.85],
    fromTarget: [-0.4, 1.3, -0.3],
    toTarget: [-0.8, 1.35, -0.5],
    fov: 44,
  },
  crane_drop: {
    fromPos: [3.2, 2.95, 4.45],
    toPos: [1.85, 1.68, 3.1],
    fromTarget: [-0.2, 1.3, -0.4],
    toTarget: [-0.25, 1.28, -0.2],
    fov: 45,
  },
  static_tripod: {
    fromPos: [1.65, 1.74, 3.15],
    toPos: [1.58, 1.72, 3.1],
    fromTarget: [-0.35, 1.32, -0.3],
    toTarget: [-0.35, 1.32, -0.3],
    fov: 43,
  },
};

function drawBoardroomDisplay(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1024;
  const H = 576;
  ctx.fillStyle = "#100b14";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  ctx.fillStyle = "#dc2626";
  ctx.fillRect(20, 20, W - 40, 82);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px monospace";
  ctx.fillText("EMERGENCY BOARD MEETING // JAN 20, 2008", 48, 74);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 36px monospace";
  ctx.fillText("UNAUTHORIZED EXPOSURE DETECTED:", 56, 178);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 76px monospace";
  ctx.fillText("€49,900,000,000", 56, 278);

  ctx.fillStyle = Math.floor(frame / 14) % 2 === 0 ? "#ef4444" : "#f59e0b";
  ctx.font = "bold 34px monospace";
  ctx.fillText("BOARD ORDER: IMMEDIATE LIQUIDATION", 56, 378);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "26px monospace";
  ctx.fillText("SOCIÉTÉ GÉNÉRALE // LA DÉFENSE PARIS HQ", 56, 464);
}

export const ExecutiveBoardroom3D: React.FC<SetProps> = ({
  pose,
  cameraMove,
}) => {
  const frame = useCurrentFrame();
  const mahoganyTex = useMemo(
    () => createWoodFloorTexture("#5e2e1b", "#3d1b0e", 3, 1),
    []
  );
  const boardScreenTex = useDynamicCanvasTexture(1024, 576, drawBoardroomDisplay, frame);
  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#0f172a"]} />
      <fogExp2 attach="fog" args={["#0f172a", 0.022]} />

      <ambientLight intensity={0.58} color="#fde68a" />
      <hemisphereLight args={["#93c5fd", "#473220", 0.78]} />
      <directionalLight
        position={[4.5, 8.0, 5.0]}
        intensity={1.55}
        color="#fff7ed"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[0, 3.2, 0.4]} intensity={3.2} color="#F59E0B" distance={8} />
      <pointLight position={[-3.5, 2.2, -1.0]} intensity={2.2} color="#ef4444" distance={6} />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#785235"
        grainHex="#56361f"
        wallTrimColor="#3b1d10"
        backWallZ={-5.4}
        aoCenters={[
          [0, 0.85, 2.2, 0.9],
          [0, -0.05, 0.45, 0.45],
          [-1.45, 0.0, 0.45, 0.45],
          [1.45, 0.0, 0.45, 0.45],
        ]}
      />

      {/* Floor-to-ceiling Glass Mullions + Night Paris Skyline */}
      {[-5.2, -2.2, 0.8, 3.8].map((wx) => (
        <mesh key={wx} position={[wx, 2.6, -5.4]} castShadow>
          <boxGeometry args={[0.18, 5.4, 0.24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 0.3, -5.4]} receiveShadow>
        <boxGeometry args={[18, 0.6, 0.28]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <NightSkyline3D />

      {/* Left Wood-Paneled Wall + Wall-Mounted Emergency Board Display */}
      <mesh position={[-4.6, 2.6, -0.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, 5.4]} />
        <meshStandardMaterial color="#3f2518" roughness={0.68} />
      </mesh>
      <Beveled3DScreen
        texture={boardScreenTex}
        width={3.1}
        height={1.74}
        position={[-4.45, 2.1, -1.6]}
        rotation={[0, Math.PI / 2, 0]}
        emissiveIntensity={0.9}
      />

      {/* Overhead Brass Linear Chandelier */}
      <group position={[0, 3.75, 0.6]}>
        <mesh>
          <boxGeometry args={[3.8, 0.08, 0.25]} />
          <meshStandardMaterial color="#d97706" metalness={0.78} roughness={0.25} />
        </mesh>
        {[-1.3, 0, 1.3].map((bx) => (
          <mesh key={bx} position={[bx, -0.1, 0]}>
            <sphereGeometry args={[0.11, 14, 12]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
        ))}
      </group>

      {/* Long Polished Mahogany Boardroom Table */}
      <group position={[0, 0, 0.95]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.09, 1.32]} />
          <meshStandardMaterial map={mahoganyTex} roughness={0.32} metalness={0.08} />
        </mesh>
        {[-1.7, 1.7].map((px) => (
          <mesh key={px} position={[px, 0.37, 0]} castShadow>
            <boxGeometry args={[0.35, 0.74, 0.72]} />
            <meshStandardMaterial color="#3b1d10" roughness={0.48} />
          </mesh>
        ))}
        {[-1.4, 0, 1.4].map((nx) => (
          <group key={nx} position={[nx, 0.8, -0.26]}>
            <mesh castShadow>
              <boxGeometry args={[0.28, 0.02, 0.36]} />
              <meshStandardMaterial color="#fef08a" roughness={0.85} />
            </mesh>
            <LatheCoffeeMug position={[0.25, -0.01, 0.05]} color="#e2e8f0" />
          </group>
        ))}
      </group>

      {/* 3 Ergonomic Leather Chairs */}
      <ErgonomicChair position={[-1.45, 0, 0.0]} rotationY={0.28} />
      <ErgonomicChair position={[0.0, 0, -0.05]} rotationY={0.08} />
      <ErgonomicChair position={[1.45, 0, 0.0]} rotationY={-0.28} />

      {/* 3 Distinct Shocked Directors (Natural Warm Skin Tones, True Shocked Expressions) */}
      <Character3D
        pose="panicked_hands_on_head"
        phaseOffset={0.1}
        position={[-1.45, 0, 0.0]}
        rotationY={0.28}
        seated
        skinColor={SKIN_TONES.warm}
        suitColor="#1e293b"
        tieColor="#0284c7"
        hairColor="#9ca3af"
        hairStyle="slick_back"
        expressionOverride="panicked"
      />
      <Character3D
        pose={pose}
        phaseOffset={0.85}
        position={[0.0, 0, -0.05]}
        rotationY={0.08}
        seated
        skinColor={SKIN_TONES.fair}
        suitColor="#334155"
        tieColor="#dc2626"
        hairColor="#241914"
        hairStyle="parted"
        expressionOverride="shocked"
      />
      <Character3D
        pose="gesturing"
        phaseOffset={1.6}
        position={[1.45, 0, 0.0]}
        rotationY={-0.28}
        seated
        skinColor={SKIN_TONES.deep}
        suitColor="#1f2937"
        tieColor="#f59e0b"
        hairColor="#181210"
        hairStyle="textured_crop"
        expressionOverride="shocked"
      />
    </>
  );
};
