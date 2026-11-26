import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraKeyframe, CameraPreset, CharacterPose } from "../types";
import { CameraRig } from "./CameraRig";
import { Character3D } from "./Character3D";
import { createTradingScreenTexture, createWoodFloorTexture } from "./materials";

interface SetProps {
  pose: CharacterPose;
  cameraPreset: CameraPreset;
}

function getCameraKeyframe(preset: CameraPreset): CameraKeyframe {
  switch (preset) {
    case "establish_wide":
      return {
        fromPos: [-3.1, 2.2, 4.3],
        toPos: [-2.2, 2.0, 3.6],
        fromTarget: [0.2, 1.1, -0.3],
        toTarget: [0.1, 1.15, -0.1],
        fov: 42,
      };
    case "hero_low_angle":
      return {
        fromPos: [1.05, 0.95, 2.35],
        toPos: [0.75, 1.06, 2.0],
        fromTarget: [0, 1.25, 0],
        toTarget: [0, 1.32, 0],
        fov: 40,
      };
    case "ots_focus":
      return {
        fromPos: [-1.45, 1.78, -1.6],
        toPos: [-1.15, 1.68, -1.35],
        fromTarget: [0.35, 1.05, 0.65],
        toTarget: [0.42, 1.02, 0.7],
        fov: 46,
      };
    case "reaction_closeup":
      return {
        fromPos: [-0.45, 1.58, 1.9],
        toPos: [-0.25, 1.54, 1.62],
        fromTarget: [0, 1.45, 0.02],
        toTarget: [0, 1.48, 0.02],
        fov: 34,
      };
    case "dramatic_push":
    default:
      return {
        fromPos: [0.35, 1.48, 2.95],
        toPos: [0.15, 1.42, 1.95],
        fromTarget: [0, 1.25, 0.05],
        toTarget: [0, 1.32, 0.02],
        fov: 38,
      };
  }
}

export const SecretBackroomTerminal3D: React.FC<SetProps> = ({
  pose,
  cameraPreset,
}) => {
  const frame = useCurrentFrame();
  const stepBucket = Math.floor(frame / 14);

  const floorTex = useMemo(
    () => createWoodFloorTexture("#9a7b5c", "#74593e", 5, 5),
    []
  );
  const overrideTex = useMemo(
    () => createTradingScreenTexture("fake_override", stepBucket),
    [stepBucket]
  );
  const keyframe = useMemo(() => getCameraKeyframe(cameraPreset), [cameraPreset]);

  return (
    <>
      <color attach="background" args={["#334155"]} />
      <fog attach="fog" args={["#334155", 10, 26]} />

      {/* Warm Practical Desk Lamp + Clear Slate-Blue Room Fill (zero murky void) */}
      <ambientLight intensity={0.68} color="#e2e8f0" />
      <hemisphereLight args={["#93c5fd", "#785a3c", 0.85]} />
      <directionalLight
        position={[-3.5, 6.2, 4.0]}
        intensity={1.5}
        color="#fde68a"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-1.0, 2.0, 0.8]} intensity={3.2} color="#fbbf24" distance={8} />
      <pointLight position={[2.2, 2.1, -1.6]} intensity={2.2} color="#38bdf8" distance={7} />

      <CameraRig keyframe={keyframe} />

      {/* Wood Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial map={floorTex} roughness={0.65} />
      </mesh>

      {/* Back & Side Slate-Blue Office Walls */}
      <mesh position={[0, 2.6, -4.0]} receiveShadow>
        <planeGeometry args={[14, 5.4]} />
        <meshStandardMaterial color="#3b5169" roughness={0.85} />
      </mesh>
      <mesh position={[4.5, 2.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[12, 5.4]} />
        <meshStandardMaterial color="#314459" roughness={0.85} />
      </mesh>

      {/* Risk Control File Bookshelf with Colored Binders */}
      <group position={[-2.4, 0, -3.45]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 2.8, 0.48]} />
          <meshStandardMaterial color="#785233" roughness={0.6} />
        </mesh>
        {[0.65, 1.35, 2.05].map((sy, rowIdx) => (
          <group key={sy} position={[0, sy, 0.06]}>
            {[-0.7, -0.45, -0.2, 0.1, 0.38, 0.65].map((bx, bIdx) => (
              <mesh key={bx} position={[bx, 0.22, 0]} castShadow>
                <boxGeometry args={[0.14, 0.42, 0.3]} />
                <meshStandardMaterial
                  color={
                    (rowIdx + bIdx) % 3 === 0
                      ? "#dc2626"
                      : (rowIdx + bIdx) % 3 === 1
                      ? "#0284c7"
                      : "#d97706"
                  }
                  roughness={0.55}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Backroom Server Rack with Blinking Status LEDs */}
      <group position={[2.4, 0, -3.2]}>
        <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2.9, 0.85]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.5} />
        </mesh>
        {[0.55, 0.95, 1.35, 1.75, 2.15].map((ry, idx) => (
          <group key={ry} position={[0, ry, 0.44]}>
            <mesh>
              <boxGeometry args={[0.92, 0.22, 0.03]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[-0.32, 0, 0.02]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial
                color={(stepBucket + idx) % 2 === 0 ? "#22c55e" : "#f59e0b"}
              />
            </mesh>
            <mesh position={[-0.22, 0, 0.02]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial
                color={(stepBucket + idx) % 3 === 0 ? "#ef4444" : "#38bdf8"}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Hero Desk & Glowing Override Terminals */}
      <group position={[0, 0, 0.65]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.35, 0.08, 0.94]} />
          <meshStandardMaterial color="#92633c" roughness={0.45} />
        </mesh>
        {[-1.04, 1.04].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.08, 0.74, 0.78]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}

        {/* Warm Architect Desk Lamp shifted slightly clear of monitor text */}
        <group position={[-1.08, 0.78, -0.22]}>
          <mesh position={[0, 0.03, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.13, 0.05, 16]} />
            <meshStandardMaterial color="#1f2937" metalness={0.5} />
          </mesh>
          <mesh position={[0.05, 0.28, 0]} rotation={[0, 0, -0.24]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.52, 10]} />
            <meshStandardMaterial color="#374151" metalness={0.6} />
          </mesh>
          <mesh position={[0.18, 0.52, 0.04]} rotation={[0.3, 0, -0.6]} castShadow>
            <coneGeometry args={[0.13, 0.18, 16]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.4} />
          </mesh>
        </group>

        {/* Dual Override Monitors with clear center gap */}
        {[-0.65, 0.68].map((mx, idx) => (
          <group
            key={mx}
            position={[mx, 1.0, 0.14]}
            rotation={[0, idx === 0 ? -0.34 : 0.34, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.68, 0.42, 0.04]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[0, 0, -0.023]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.62, 0.36]} />
              <meshBasicMaterial map={overrideTex} />
            </mesh>
          </group>
        ))}

        {/* Paperwork Folder Stack */}
        <mesh position={[0.36, 0.8, -0.18]} rotation={[0, 0.22, 0]} castShadow>
          <boxGeometry args={[0.26, 0.05, 0.34]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
      </group>

      {/* Hero Character leaning in / typing fake override */}
      <Character3D
        pose={pose}
        position={[0, 0, 0.05]}
        rotationY={-0.16}
        seated
        suitColor="#1e293b"
        tieColor="#f59e0b"
        hairColor="#2b1d19"
        expressionOverride={pose === "typing" ? "focused" : undefined}
      />
    </>
  );
};
