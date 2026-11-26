import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraKeyframe, CameraPreset, CharacterPose } from "../types";
import { CameraRig } from "./CameraRig";
import { Character3D } from "./Character3D";
import {
  createCitySkylineTexture,
  createTradingScreenTexture,
  createWoodFloorTexture,
} from "./materials";

interface SetProps {
  pose: CharacterPose;
  cameraPreset: CameraPreset;
}

function getCameraKeyframe(preset: CameraPreset): CameraKeyframe {
  switch (preset) {
    case "establish_wide":
      return {
        fromPos: [3.8, 2.35, 5.2],
        toPos: [2.7, 2.15, 4.4],
        fromTarget: [0, 1.15, -0.4],
        toTarget: [0, 1.2, -0.2],
        fov: 44,
      };
    case "hero_low_angle":
      return {
        fromPos: [-1.3, 1.1, 2.85],
        toPos: [-1.0, 1.18, 2.45],
        fromTarget: [0.05, 1.32, 0],
        toTarget: [0, 1.38, 0],
        fov: 40,
      };
    case "ots_focus":
      return {
        fromPos: [1.55, 1.82, 2.35],
        toPos: [1.25, 1.72, 2.05],
        fromTarget: [-2.8, 1.6, -2.5],
        toTarget: [-3.2, 1.65, -2.6],
        fov: 42,
      };
    case "reaction_closeup":
      return {
        fromPos: [0.68, 1.72, 2.75],
        toPos: [0.42, 1.64, 2.35],
        fromTarget: [-0.15, 1.25, 0.25],
        toTarget: [-0.1, 1.28, 0.25],
        fov: 42,
      };
    case "dramatic_push":
    default:
      return {
        fromPos: [0.35, 1.62, 3.4],
        toPos: [0.15, 1.52, 2.2],
        fromTarget: [0, 1.35, 0],
        toTarget: [0, 1.4, 0],
        fov: 39,
      };
  }
}

export const ExecutiveBoardroom3D: React.FC<SetProps> = ({
  pose,
  cameraPreset,
}) => {
  const frame = useCurrentFrame();
  const stepBucket = Math.floor(frame / 16);

  const floorTex = useMemo(
    () => createWoodFloorTexture("#c9a279", "#9e754d", 6, 6),
    []
  );
  const skylineTex = useMemo(
    () => createCitySkylineTexture("#93c5fd", "#fde68a", "#475569", "#fef3c7"),
    []
  );
  const marginTex = useMemo(
    () => createTradingScreenTexture("margin_call", stepBucket),
    [stepBucket]
  );
  const keyframe = useMemo(() => getCameraKeyframe(cameraPreset), [cameraPreset]);

  return (
    <>
      <color attach="background" args={["#fef3c7"]} />
      <fog attach="fog" args={["#fef3c7", 15, 36]} />

      {/* Warm High-Floor Executive Daylight + Brass Chandelier */}
      <ambientLight intensity={0.75} color="#fffbeb" />
      <hemisphereLight args={["#fef3c7", "#a17c56", 0.95]} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={1.9}
        color="#fff7ed"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4, 5, -3]} intensity={0.8} color="#bfdbfe" />

      <CameraRig keyframe={keyframe} />

      {/* Parquet Wood Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial map={floorTex} roughness={0.45} />
      </mesh>

      {/* Panoramic Skyline Glass Wall Behind */}
      <mesh position={[0, 3.1, -5.8]}>
        <planeGeometry args={[18, 6.4]} />
        <meshBasicMaterial map={skylineTex} />
      </mesh>
      {[-5.5, -2.2, 2.2, 5.5].map((wx) => (
        <mesh key={wx} position={[wx, 3.1, -5.45]} castShadow>
          <boxGeometry args={[0.18, 6.4, 0.22]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} />
        </mesh>
      ))}

      {/* Left Wood-Paneled Wall with Crisis Projection Screen */}
      <mesh position={[-5.6, 2.8, -0.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, 5.8]} />
        <meshStandardMaterial color="#5c3d28" roughness={0.65} />
      </mesh>
      <group position={[-5.45, 2.15, -1.8]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 2.1, 0.08]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[3.15, 1.88]} />
          <meshBasicMaterial map={marginTex} />
        </mesh>
      </group>

      {/* Overhead Brass Linear Chandelier */}
      <group position={[0, 3.85, 0.6]}>
        <mesh>
          <boxGeometry args={[3.8, 0.08, 0.25]} />
          <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.25} />
        </mesh>
        {[-1.3, 0, 1.3].map((bx) => (
          <mesh key={bx} position={[bx, -0.1, 0]}>
            <sphereGeometry args={[0.11, 14, 12]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
        ))}
      </group>

      {/* Long Polished Mahogany Conference Table (placed at waist height z=1.1 so foreground characters stay crisp) */}
      <group position={[0, 0, 1.05]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.09, 1.3]} />
          <meshStandardMaterial color="#6b341e" roughness={0.3} metalness={0.08} />
        </mesh>
        {[-1.7, 1.7].map((px) => (
          <mesh key={px} position={[px, 0.37, 0]} castShadow>
            <boxGeometry args={[0.35, 0.74, 0.72]} />
            <meshStandardMaterial color="#3f1e11" roughness={0.45} />
          </mesh>
        ))}
        {/* Legal Pads & Water Glasses */}
        {[-1.3, 0, 1.3].map((nx) => (
          <group key={nx} position={[nx, 0.8, -0.26]}>
            <mesh castShadow>
              <boxGeometry args={[0.28, 0.02, 0.36]} />
              <meshStandardMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0.22, 0.06, 0.04]} castShadow>
              <cylinderGeometry args={[0.04, 0.032, 0.12, 12]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Hero Character Seated Center-Table */}
      <Character3D
        pose={pose}
        position={[0, 0, 0.05]}
        rotationY={0.12}
        seated
        suitColor="#1e293b"
        tieColor="#dc2626"
        hairColor="#2b1d19"
      />

      {/* Two Shocked/Gesturing Senior Bank Executives Flanking */}
      <Character3D
        pose="panicked_hands_on_head"
        position={[-1.45, 0, 0.1]}
        rotationY={0.34}
        seated
        suitColor="#334155"
        tieColor="#0284c7"
        hairColor="#9ca3af"
      />
      <Character3D
        pose="gesturing"
        position={[1.45, 0, 0.1]}
        rotationY={-0.34}
        seated
        suitColor="#1f2937"
        tieColor="#475569"
        hairColor="#6b7280"
      />
    </>
  );
};
