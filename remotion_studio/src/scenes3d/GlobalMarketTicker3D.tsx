import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraKeyframe, CameraPreset, CharacterPose } from "../types";
import { CameraRig } from "./CameraRig";
import { Character3D } from "./Character3D";
import {
  createMarbleGridTexture,
  createTradingScreenTexture,
} from "./materials";

interface SetProps {
  pose: CharacterPose;
  cameraPreset: CameraPreset;
}

function getCameraKeyframe(preset: CameraPreset): CameraKeyframe {
  switch (preset) {
    case "establish_wide":
      return {
        fromPos: [-3.4, 2.3, 5.4],
        toPos: [-2.2, 2.05, 4.5],
        fromTarget: [0, 1.35, -1.2],
        toTarget: [0, 1.4, -1.0],
        fov: 45,
      };
    case "hero_low_angle":
      return {
        fromPos: [1.15, 0.92, 2.95],
        toPos: [0.85, 1.05, 2.55],
        fromTarget: [0, 1.35, -0.4],
        toTarget: [0, 1.42, -0.4],
        fov: 42,
      };
    case "ots_focus":
      return {
        fromPos: [-1.1, 1.65, 2.45],
        toPos: [-0.85, 1.62, 2.0],
        fromTarget: [0.1, 1.85, -3.5],
        toTarget: [0.0, 1.9, -3.8],
        fov: 44,
      };
    case "reaction_closeup":
      return {
        fromPos: [0.42, 1.56, 2.25],
        toPos: [0.25, 1.54, 1.85],
        fromTarget: [0, 1.48, 0.45],
        toTarget: [0, 1.5, 0.45],
        fov: 34,
      };
    case "dramatic_push":
    default:
      return {
        fromPos: [0, 1.55, 3.8],
        toPos: [0, 1.45, 2.45],
        fromTarget: [0, 1.45, -0.8],
        toTarget: [0, 1.5, -0.8],
        fov: 40,
      };
  }
}

export const GlobalMarketTicker3D: React.FC<SetProps> = ({
  pose,
  cameraPreset,
}) => {
  const frame = useCurrentFrame();
  const stepBucket = Math.floor(frame / 10);

  const floorTex = useMemo(
    () => createMarbleGridTexture("#283548", "#475569", 8),
    []
  );
  const crashTex = useMemo(
    () => createTradingScreenTexture("crash_wall", stepBucket),
    [stepBucket]
  );
  const keyframe = useMemo(() => getCameraKeyframe(cameraPreset), [cameraPreset]);

  // Animated 3D plunging bar heights
  const barHeights = [2.6, 2.35, 2.1, 1.75, 1.35, 0.92, 0.52, 0.28];

  return (
    <>
      <color attach="background" args={["#1e293b"]} />
      <fog attach="fog" args={["#1e293b", 14, 34]} />

      {/* Broadcast Exchange Studio 3-Point Rig */}
      <ambientLight intensity={0.62} color="#e2e8f0" />
      <hemisphereLight args={["#93c5fd", "#475569", 0.9]} />
      <directionalLight
        position={[4, 8, 5]}
        intensity={1.75}
        color="#fff1f2"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[0, 3.6, -2.2]} intensity={3.4} color="#ef4444" distance={10} />
      <pointLight position={[-3.5, 3.0, 2.0]} intensity={2.4} color="#38bdf8" distance={9} />

      <CameraRig keyframe={keyframe} />

      {/* Exchange Stage Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial map={floorTex} roughness={0.35} metalness={0.2} />
      </mesh>

      {/* Circular Raised Command Dais */}
      <mesh position={[0, 0.08, 0.25]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.8, 0.16, 40]} />
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.165, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.38, 2.48, 48]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>

      {/* Panoramic 3D LED Crash Wall */}
      <group position={[0, 2.25, -4.1]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[9.2, 4.1, 0.25]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.1, 0.14]}>
          <planeGeometry args={[8.6, 3.5]} />
          <meshBasicMaterial map={crashTex} />
        </mesh>

        {/* Top Ticker Crown Bar */}
        <mesh position={[0, 2.2, 0.16]}>
          <boxGeometry args={[9.4, 0.35, 0.15]} />
          <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Physical 3D Plunging Red Chart Columns Flanking the Stage */}
      {barHeights.map((baseH, idx) => {
        const animScale = 0.88 + Math.sin(frame * 0.12 + idx) * 0.08;
        const h = baseH * animScale;
        const bx = -3.6 + idx * 1.02;
        return (
          <mesh
            key={idx}
            position={[bx, h / 2, -2.55]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.54, h, 0.54]} />
            <meshStandardMaterial
              color={idx >= 4 ? "#ef4444" : "#38bdf8"}
              emissive={idx >= 4 ? "#991b1b" : "#0369a1"}
              emissiveIntensity={0.35}
              roughness={0.35}
            />
          </mesh>
        );
      })}

      {/* Overhead Light Truss */}
      <mesh position={[0, 4.8, -1.0]}>
        <boxGeometry args={[10.5, 0.22, 0.28]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Standing Hero Trader Reacting to the Crash Wall */}
      <Character3D
        pose={pose}
        position={[0, 0.16, 0.5]}
        rotationY={0.14}
        seated={false}
        suitColor="#1e293b"
        tieColor="#ef4444"
        hairColor="#2b1d19"
        expressionOverride={
          pose === "pointing" || pose === "panicked_hands_on_head"
            ? "panicked"
            : "shocked"
        }
      />
    </>
  );
};
