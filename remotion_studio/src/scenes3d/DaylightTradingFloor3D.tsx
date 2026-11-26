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
        fromPos: [3.6, 2.55, 5.2],
        toPos: [2.4, 2.25, 4.4],
        fromTarget: [0, 1.1, -0.4],
        toTarget: [0, 1.15, -0.2],
        fov: 42,
      };
    case "hero_low_angle":
      return {
        fromPos: [-1.15, 0.98, 2.65],
        toPos: [-0.85, 1.08, 2.3],
        fromTarget: [0.05, 1.25, 0.05],
        toTarget: [0.0, 1.32, 0.0],
        fov: 40,
      };
    case "ots_focus":
      return {
        fromPos: [1.35, 1.78, -1.35],
        toPos: [1.05, 1.65, -1.15],
        fromTarget: [-0.45, 1.05, 0.72],
        toTarget: [-0.55, 1.02, 0.75],
        fov: 42,
      };
    case "reaction_closeup":
      return {
        fromPos: [0.55, 1.62, 2.05],
        toPos: [0.35, 1.58, 1.72],
        fromTarget: [0, 1.48, 0.05],
        toTarget: [0, 1.5, 0.05],
        fov: 35,
      };
    case "dramatic_push":
    default:
      return {
        fromPos: [-0.4, 1.55, 3.2],
        toPos: [-0.15, 1.48, 2.15],
        fromTarget: [0, 1.32, 0.1],
        toTarget: [0, 1.38, 0.05],
        fov: 38,
      };
  }
}

export const DaylightTradingFloor3D: React.FC<SetProps> = ({
  pose,
  cameraPreset,
}) => {
  const frame = useCurrentFrame();
  const stepBucket = Math.floor(frame / 18);

  const floorTex = useMemo(
    () => createWoodFloorTexture("#dfc098", "#bd9565", 7, 7),
    []
  );
  const skylineTex = useMemo(
    () => createCitySkylineTexture("#60a5fa", "#dbeafe", "#64748b", "#f8fafc"),
    []
  );
  const screenTex = useMemo(
    () => createTradingScreenTexture("green_charts", stepBucket),
    [stepBucket]
  );

  const keyframe = useMemo(() => getCameraKeyframe(cameraPreset), [cameraPreset]);

  return (
    <>
      <color attach="background" args={["#dbeafe"]} />
      <fog attach="fog" args={["#dbeafe", 14, 34]} />

      {/* Bright Daylight 3-Point Illumination */}
      <ambientLight intensity={0.72} color="#f8fafc" />
      <hemisphereLight args={["#e0f2fe", "#d6b89c", 0.95]} />
      <directionalLight
        position={[5.5, 8.5, 4.5]}
        intensity={2.05}
        color="#fff6e5"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <directionalLight position={[-6, 4, -3]} intensity={0.75} color="#bfdbfe" />

      <CameraRig keyframe={keyframe} />

      {/* Warm Oak Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} />
      </mesh>

      {/* Bright Glass Curtain Wall & Paris Skyline Backdrop */}
      <mesh position={[0, 3.2, -6.2]}>
        <planeGeometry args={[18, 6.8]} />
        <meshBasicMaterial map={skylineTex} />
      </mesh>

      {/* Architectural Mullions */}
      {[-6, -3, 0, 3, 6].map((x) => (
        <mesh key={x} position={[x, 3.0, -5.8]} castShadow>
          <boxGeometry args={[0.18, 6.4, 0.22]} />
          <meshStandardMaterial color="#334155" metalness={0.35} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.45, -5.8]} receiveShadow>
        <boxGeometry args={[18, 0.9, 0.28]} />
        <meshStandardMaterial color="#475569" roughness={0.6} />
      </mesh>

      {/* Left Teal-Slate Accent Wall */}
      <mesh position={[-7.5, 3.0, -0.5]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 6.4]} />
        <meshStandardMaterial color="#2f6678" roughness={0.8} />
      </mesh>

      {/* Hero Trading Desk (Low profile in front so character face & chest stay unobstructed) */}
      <group position={[0, 0, 0.65]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.07, 0.92]} />
          <meshStandardMaterial color="#e7c697" roughness={0.45} />
        </mesh>
        {[-1.12, 1.12].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.08, 0.74, 0.78]} />
            <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}

        {/* Angled Dual Monitors Left/Right leaving crisp center V-sightline */}
        {[-0.72, 0.72].map((mx, idx) => (
          <group
            key={mx}
            position={[mx, 1.0, 0.12]}
            rotation={[0, idx === 0 ? -0.35 : 0.35, 0]}
          >
            <mesh position={[0, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.03, 0.04, 0.16, 12]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.42, 0.04]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, -0.023]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.62, 0.36]} />
              <meshBasicMaterial map={screenTex} />
            </mesh>
            {/* Front badge/glow on monitor back */}
            <mesh position={[0, 0, 0.022]}>
              <planeGeometry args={[0.16, 0.04]} />
              <meshBasicMaterial color="#94a3b8" />
            </mesh>
          </group>
        ))}

        {/* Desk Props: Coffee Mug + Keyboard */}
        <mesh position={[0, 0.79, 0.04]} castShadow>
          <boxGeometry args={[0.46, 0.025, 0.16]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.32, 0.83, -0.14]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.1, 14]} />
          <meshStandardMaterial color="#f97316" roughness={0.35} />
        </mesh>
      </group>

      {/* Office Swivel Chair behind Hero */}
      <group position={[0, 0, -0.25]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.56, 0.08, 0.52]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.88, -0.24]} castShadow>
          <boxGeometry args={[0.52, 0.72, 0.09]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.48, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
      </group>

      {/* Hero Articulated 3D Trader */}
      <Character3D
        pose={pose}
        position={[0, 0, 0.05]}
        rotationY={0.18}
        seated
        suitColor="#1e3a5f"
        tieColor="#e11d48"
        hairColor="#2b1d19"
      />

      {/* Background Colleague Traders + Desks */}
      {[
        { x: -3.2, z: -2.4, suit: "#334155", tie: "#0284c7", hair: "#4a3228" },
        { x: 3.1, z: -2.6, suit: "#1e293b", tie: "#059669", hair: "#1f2937" },
      ].map((col, idx) => (
        <group key={idx} position={[col.x, 0, col.z]}>
          <mesh position={[0, 0.74, 0.55]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.07, 0.82]} />
            <meshStandardMaterial color="#dfc098" roughness={0.5} />
          </mesh>
          {[-0.84, 0.84].map((lx) => (
            <mesh key={lx} position={[lx, 0.37, 0.55]} castShadow>
              <boxGeometry args={[0.07, 0.74, 0.68]} />
              <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, 1.0, 0.62]} castShadow>
            <boxGeometry args={[0.62, 0.38, 0.04]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <Character3D
            pose="typing"
            position={[0, 0, 0]}
            rotationY={idx === 0 ? 0.28 : -0.24}
            seated
            suitColor={col.suit}
            tieColor={col.tie}
            hairColor={col.hair}
          />
        </group>
      ))}

      {/* Potted Office Plants */}
      {[-4.8, 4.6].map((px) => (
        <group key={px} position={[px, 0, -4.4]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.22, 0.7, 16]} />
            <meshStandardMaterial color="#c2410c" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.98, 0]} castShadow>
            <dodecahedronGeometry args={[0.48, 1]} />
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </>
  );
};
