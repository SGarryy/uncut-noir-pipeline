import React, { useMemo } from "react";
import type { CameraKeyframe, CameraPreset, CharacterPose } from "../types";
import { CameraRig } from "./CameraRig";
import { Character3D } from "./Character3D";
import { createWoodFloorTexture } from "./materials";

interface SetProps {
  pose: CharacterPose;
  cameraPreset: CameraPreset;
}

function getCameraKeyframe(preset: CameraPreset): CameraKeyframe {
  switch (preset) {
    case "establish_wide":
      return {
        fromPos: [-3.3, 2.35, 5.1],
        toPos: [-2.2, 2.1, 4.2],
        fromTarget: [0, 1.35, -0.8],
        toTarget: [0, 1.38, -0.6],
        fov: 44,
      };
    case "hero_low_angle":
      return {
        fromPos: [1.15, 1.0, 2.85],
        toPos: [0.85, 1.1, 2.45],
        fromTarget: [0, 1.35, -0.3],
        toTarget: [0, 1.4, -0.2],
        fov: 40,
      };
    case "ots_focus":
      return {
        fromPos: [-1.15, 1.72, 2.3],
        toPos: [-0.95, 1.65, 1.95],
        fromTarget: [0, 1.95, -2.5],
        toTarget: [0, 2.0, -2.5],
        fov: 42,
      };
    case "reaction_closeup":
      return {
        fromPos: [0.42, 1.62, 2.15],
        toPos: [0.22, 1.58, 1.75],
        fromTarget: [0, 1.48, 0.25],
        toTarget: [0, 1.5, 0.25],
        fov: 35,
      };
    case "dramatic_push":
    default:
      return {
        fromPos: [0.3, 1.58, 3.45],
        toPos: [0.12, 1.48, 2.25],
        fromTarget: [0, 1.38, 0],
        toTarget: [0, 1.44, -0.1],
        fov: 39,
      };
  }
}

export const FederalCourtroom3D: React.FC<SetProps> = ({
  pose,
  cameraPreset,
}) => {
  const floorTex = useMemo(
    () => createWoodFloorTexture("#cfa06e", "#a47443", 6, 6),
    []
  );
  const keyframe = useMemo(() => getCameraKeyframe(cameraPreset), [cameraPreset]);

  return (
    <>
      <color attach="background" args={["#f5efe6"]} />
      <fog attach="fog" args={["#f5efe6", 15, 34]} />

      {/* Bright Overhead Courtroom Skylight + Warm Oak Bounce */}
      <ambientLight intensity={0.75} color="#fff7ed" />
      <hemisphereLight args={["#f8fafc", "#b88655", 0.95]} />
      <directionalLight
        position={[3.5, 9.0, 4.5]}
        intensity={1.95}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <directionalLight position={[-4.5, 5.0, 2.0]} intensity={0.75} color="#dbeafe" />

      <CameraRig keyframe={keyframe} />

      {/* Warm Polished Wood Courtroom Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 22]} />
        <meshStandardMaterial map={floorTex} roughness={0.48} />
      </mesh>

      {/* Cream Plaster Upper Back Wall + Honey-Oak Wainscoting */}
      <mesh position={[0, 3.3, -4.6]} receiveShadow>
        <planeGeometry args={[16, 6.8]} />
        <meshStandardMaterial color="#f1e8dc" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.25, -4.55]} receiveShadow>
        <boxGeometry args={[16, 2.5, 0.12]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.55} />
      </mesh>

      {/* Fluted Oak Pilasters & Brass Court Seal Behind Judge */}
      {[-4.2, -2.1, 2.1, 4.2].map((px) => (
        <mesh key={px} position={[px, 2.7, -4.4]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 5.4, 0.28]} />
          <meshStandardMaterial color="#7c4d25" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 3.68, -4.48]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.08, 32]} />
        <meshStandardMaterial color="#d97706" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Raised Judge's Dais & Bench (Rear Center) */}
      <group position={[0, 0, -2.75]}>
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[4.8, 0.5, 2.1]} />
          <meshStandardMaterial color="#7c4d25" roughness={0.5} />
        </mesh>
        {/* Bench Front Panel */}
        <mesh position={[0, 0.92, 0.72]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.95, 0.45]} />
          <meshStandardMaterial color="#6b3f1d" roughness={0.45} />
        </mesh>
        {/* Wooden Gavel & Sounding Block */}
        <group position={[0.68, 1.43, 0.72]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.05, 16]} />
            <meshStandardMaterial color="#4a2b13" />
          </mesh>
          <mesh position={[-0.14, 0.04, 0]} rotation={[0, 0.3, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.24, 10]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
          <mesh position={[-0.04, 0.06, 0.02]} rotation={[Math.PI / 2, 0, 0.3]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.12, 12]} />
            <meshStandardMaterial color="#5c3317" />
          </mesh>
        </group>

        {/* Seated Gray-Haired Judge in Robes */}
        <Character3D
          pose="gesturing"
          position={[0, 0.5, -0.05]}
          rotationY={0}
          scale={1.06}
          seated
          suitColor="#111827"
          hairColor="#9ca3af"
          isJudge
          expressionOverride="serious"
        />
      </group>

      {/* Defense Table (Foreground waist height) */}
      <group position={[0, 0, 0.92]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.08, 0.88]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.42} />
        </mesh>
        {[-1.1, 1.1].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.1, 0.74, 0.72]} />
            <meshStandardMaterial color="#6b3f1d" />
          </mesh>
        ))}
        {/* Brass Desk Microphone & Legal Evidence Folders */}
        <group position={[0.38, 0.79, -0.16]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.08, 0.03, 14]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation={[-0.35, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.28, 8]} />
            <meshStandardMaterial color="#d97706" metalness={0.7} />
          </mesh>
        </group>
        <mesh position={[-0.45, 0.8, -0.1]} rotation={[0, -0.18, 0]} castShadow>
          <boxGeometry args={[0.32, 0.05, 0.4]} />
          <meshStandardMaterial color="#fef3c7" />
        </mesh>
      </group>

      {/* Defending Trader (Foreground Hero) */}
      <Character3D
        pose={pose}
        position={[0, 0, 0.28]}
        rotationY={-0.14}
        seated
        suitColor="#1e293b"
        tieColor="#475569"
        hairColor="#2b1d19"
      />
    </>
  );
};
