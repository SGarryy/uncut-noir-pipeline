import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CharacterPose, FaceExpression } from "../types";
import { INK_HEX, createFaceDecalTexture } from "./materials";

export interface Character3DProps {
  pose: CharacterPose;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  seated?: boolean;
  suitColor?: string;
  tieColor?: string;
  hairColor?: string;
  skinColor?: string;
  isJudge?: boolean;
  expressionOverride?: FaceExpression;
}

function resolveExpression(
  pose: CharacterPose,
  override?: FaceExpression
): FaceExpression {
  if (override) {
    return override;
  }
  switch (pose) {
    case "typing":
      return "focused";
    case "panicked_hands_on_head":
      return "panicked";
    case "defending":
      return "serious";
    case "pointing":
      return "shocked";
    case "gesturing":
    default:
      return "neutral";
  }
}

export const Character3D: React.FC<Character3DProps> = ({
  pose,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  seated = false,
  suitColor = "#1e293b",
  tieColor = "#dc2626",
  hairColor = "#2b1d19",
  skinColor = "#fcfaf7",
  isJudge = false,
  expressionOverride,
}) => {
  const frame = useCurrentFrame();
  const expression = resolveExpression(pose, expressionOverride);
  const isBlinking = frame % 95 >= 91;

  const faceTexture = useMemo(
    () => createFaceDecalTexture(expression, isBlinking),
    [expression, isBlinking]
  );

  const torsoGeometry = useMemo(() => {
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.03),
      new THREE.Vector2(0.32, 0.18),
      new THREE.Vector2(0.30, 0.42),
      new THREE.Vector2(0.24, 0.64),
      new THREE.Vector2(0.15, 0.74),
      new THREE.Vector2(0.0, 0.76),
    ];
    return new THREE.LatheGeometry(points, 32);
  }, []);

  const inkMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: INK_HEX,
        side: THREE.BackSide,
      }),
    []
  );

  // Deterministic procedural joint angles driven strictly by `frame` + `pose`
  const t = frame / 30;
  const breathe = Math.sin(t * 2.4) * 0.014;
  let torsoPitch = 0.04;
  let torsoYaw = 0;
  let headPitch = 0;
  let headYaw = 0;
  let headRoll = 0;

  let leftShoulderX = -0.25;
  let leftShoulderZ = 0.22;
  let leftElbowX = -0.35;
  let leftElbowZ = 0;

  let rightShoulderX = -0.25;
  let rightShoulderZ = -0.22;
  let rightElbowX = -0.35;
  let rightElbowZ = 0;

  if (pose === "typing") {
    torsoPitch = 0.14;
    headPitch = 0.16 + Math.sin(t * 3.1) * 0.04;
    headYaw = Math.sin(t * 1.4) * 0.18;
    leftShoulderX = -0.88 + Math.sin(t * 14) * 0.08;
    leftShoulderZ = 0.14;
    leftElbowX = -0.95 + Math.cos(t * 14) * 0.12;
    rightShoulderX = -0.88 + Math.cos(t * 14) * 0.08;
    rightShoulderZ = -0.14;
    rightElbowX = -0.95 + Math.sin(t * 14) * 0.12;
  } else if (pose === "gesturing") {
    torsoPitch = 0.05;
    torsoYaw = Math.sin(t * 2.1) * 0.08;
    headPitch = Math.sin(t * 3.0) * 0.07;
    headYaw = Math.sin(t * 1.6) * 0.15;
    headRoll = Math.sin(t * 2.2) * 0.05;
    leftShoulderX = -0.62 + Math.sin(t * 3.8) * 0.22;
    leftShoulderZ = 0.36 + Math.cos(t * 3.2) * 0.14;
    leftElbowX = -0.92 + Math.sin(t * 4.5) * 0.18;
    rightShoulderX = -0.74 + Math.cos(t * 3.8) * 0.24;
    rightShoulderZ = -0.38 - Math.sin(t * 3.2) * 0.14;
    rightElbowX = -0.88 + Math.cos(t * 4.5) * 0.2;
  } else if (pose === "pointing") {
    torsoYaw = -0.14;
    headYaw = 0.22 + Math.sin(t * 1.8) * 0.05;
    headPitch = -0.05;
    leftShoulderX = -0.22;
    leftShoulderZ = 0.24;
    leftElbowX = -0.42;
    rightShoulderX = -1.32 + Math.sin(t * 5.0) * 0.07;
    rightShoulderZ = -0.36;
    rightElbowX = -0.18;
  } else if (pose === "panicked_hands_on_head") {
    const shake = Math.sin(t * 18) * 0.035;
    torsoPitch = -0.06;
    headPitch = -0.1 + shake;
    headYaw = Math.sin(t * 5.2) * 0.1;
    headRoll = Math.sin(t * 6.5) * 0.05;
    // Elbows lifted out and forward; forearms fold inward/up so mittens frame the head temples
    leftShoulderX = -0.45 + shake;
    leftShoulderZ = 1.85;
    leftElbowX = -0.35;
    leftElbowZ = 1.75;

    rightShoulderX = -0.45 - shake;
    rightShoulderZ = -1.85;
    rightElbowX = -0.35;
    rightElbowZ = -1.75;
  } else if (pose === "defending") {
    torsoPitch = 0.08;
    headPitch = 0.04;
    headYaw = Math.sin(t * 1.5) * 0.22;
    headRoll = 0.06;
    leftShoulderX = -0.82 + Math.sin(t * 3.4) * 0.1;
    leftShoulderZ = 0.42;
    leftElbowX = -1.05;
    rightShoulderX = -0.82 + Math.sin(t * 3.4 + 0.6) * 0.1;
    rightShoulderZ = -0.42;
    rightElbowX = -1.05;
  }

  const hipHeight = seated ? 0.56 : 0.72;
  const thighPitch = seated ? -1.42 : 0.04;
  const kneePitch = seated ? 1.44 : 0.05;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Pelvis / Body Pivot */}
      <group position={[0, hipHeight + breathe, 0]}>
        <group rotation={[torsoPitch, torsoYaw, 0]}>
          {/* Pear/Bean Suit Torso */}
          <mesh geometry={torsoGeometry} scale={[1.05, 1, 0.88]} castShadow receiveShadow>
            <meshStandardMaterial color={suitColor} roughness={0.65} />
          </mesh>
          <mesh geometry={torsoGeometry} scale={[1.095, 1.03, 0.92]} material={inkMat} />

          {/* Shirt Collar + Tie or Judge Jabot */}
          <mesh position={[0, 0.68, 0.15]} rotation={[0.28, 0, 0]} castShadow>
            <boxGeometry args={[0.16, 0.1, 0.08]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
          {isJudge ? (
            <mesh position={[0, 0.52, 0.24]} rotation={[0.18, 0, 0]} castShadow>
              <boxGeometry args={[0.13, 0.28, 0.03]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </mesh>
          ) : (
            <group position={[0, 0.54, 0.27]} rotation={[0.14, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.065, 0.28, 0.025]} />
                <meshStandardMaterial color={tieColor} roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.15, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.042, 0.07, 4]} />
                <meshStandardMaterial color={tieColor} roughness={0.45} />
              </mesh>
            </group>
          )}

          {/* Neck + Articulated 3D Head (seated flush on collar, no seam gap) */}
          <group position={[0, 0.72, 0.02]} rotation={[headPitch, headYaw, headRoll]}>
            <mesh position={[0, 0.09, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.088, 0.2, 16]} />
              <meshStandardMaterial color={skinColor} roughness={0.7} />
            </mesh>

            {/* 3D Squircle/Round Head */}
            <group position={[0, 0.37, 0]}>
              <mesh scale={[1.04, 0.98, 0.96]} castShadow receiveShadow>
                <sphereGeometry args={[0.31, 36, 28]} />
                <meshStandardMaterial color={skinColor} roughness={0.72} />
              </mesh>
              <mesh scale={[1.088, 1.028, 1.008]} material={inkMat}>
                <sphereGeometry args={[0.31, 36, 28]} />
              </mesh>

              {/* Front Spherical Patch Face Decal (+Z) */}
              <mesh scale={[1.045, 0.985, 0.965]}>
                <sphereGeometry
                  args={[
                    0.312,
                    32,
                    24,
                    Math.PI * 0.5 - Math.PI * 0.32,
                    Math.PI * 0.64,
                    Math.PI * 0.25,
                    Math.PI * 0.52,
                  ]}
                />
                <meshBasicMaterial map={faceTexture} transparent />
              </mesh>

              {/* Sculpted 3D Hair Cap + Side Swoop Tuft */}
              <mesh
                position={[0, 0.06, -0.04]}
                rotation={[-0.24, 0, 0]}
                scale={[1.06, 0.96, 1.0]}
                castShadow
              >
                <sphereGeometry
                  args={[0.318, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]}
                />
                <meshStandardMaterial color={hairColor} roughness={0.62} />
              </mesh>
              <mesh
                position={[0, 0.06, -0.04]}
                rotation={[-0.24, 0, 0]}
                scale={[1.1, 1.0, 1.04]}
                material={inkMat}
              >
                <sphereGeometry
                  args={[0.318, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]}
                />
              </mesh>
              <mesh
                position={[0.04, 0.28, 0.12]}
                rotation={[0.42, 0.18, -0.25]}
                scale={[1.3, 0.72, 0.9]}
                castShadow
              >
                <sphereGeometry args={[0.11, 18, 14]} />
                <meshStandardMaterial color={hairColor} roughness={0.62} />
              </mesh>
            </group>
          </group>

          {/* Left Articulated Arm */}
          <group
            position={[0.29, 0.63, 0.02]}
            rotation={[leftShoulderX, 0, leftShoulderZ]}
          >
            <mesh castShadow>
              <sphereGeometry args={[0.055, 14, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.17, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
            </mesh>

            <group position={[0, -0.34, 0]} rotation={[leftElbowX, 0, leftElbowZ]}>
              <mesh castShadow>
                <sphereGeometry args={[0.044, 12, 10]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.15, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.15, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
              </mesh>
              <group position={[0, -0.33, 0.01]}>
                <mesh scale={[0.92, 1.18, 0.72]} castShadow>
                  <sphereGeometry args={[0.072, 16, 14]} />
                  <meshStandardMaterial color={skinColor} roughness={0.7} />
                </mesh>
                <mesh scale={[1.04, 1.28, 0.82]} material={inkMat}>
                  <sphereGeometry args={[0.072, 16, 14]} />
                </mesh>
                <mesh position={[-0.055, 0.02, 0.03]} rotation={[0, 0, 0.5]}>
                  <capsuleGeometry args={[0.02, 0.035, 6, 8]} />
                  <meshStandardMaterial color={skinColor} roughness={0.7} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Right Articulated Arm */}
          <group
            position={[-0.29, 0.63, 0.02]}
            rotation={[rightShoulderX, 0, rightShoulderZ]}
          >
            <mesh castShadow>
              <sphereGeometry args={[0.055, 14, 12]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              <meshStandardMaterial color={suitColor} roughness={0.65} />
            </mesh>
            <mesh position={[0, -0.17, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
            </mesh>

            <group position={[0, -0.34, 0]} rotation={[rightElbowX, 0, rightElbowZ]}>
              <mesh castShadow>
                <sphereGeometry args={[0.044, 12, 10]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.15, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                <meshStandardMaterial color={suitColor} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.15, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
              </mesh>
              <group position={[0, -0.33, 0.01]}>
                <mesh scale={[0.92, 1.18, 0.72]} castShadow>
                  <sphereGeometry args={[0.072, 16, 14]} />
                  <meshStandardMaterial color={skinColor} roughness={0.7} />
                </mesh>
                <mesh scale={[1.04, 1.28, 0.82]} material={inkMat}>
                  <sphereGeometry args={[0.072, 16, 14]} />
                </mesh>
                <mesh position={[0.055, 0.02, 0.03]} rotation={[0, 0, -0.5]}>
                  <capsuleGeometry args={[0.02, 0.035, 6, 8]} />
                  <meshStandardMaterial color={skinColor} roughness={0.7} />
                </mesh>
              </group>
            </group>
          </group>
        </group>

        {/* Left & Right Articulated Legs + Shoes */}
        {[-0.14, 0.14].map((hipX, legIdx) => (
          <group
            key={legIdx}
            position={[hipX, 0.04, 0]}
            rotation={[thighPitch, 0, 0]}
          >
            <mesh position={[0, -0.17, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.048, 0.34, 14]} />
              <meshStandardMaterial color="#1f2937" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.17, 0]} scale={[1.16, 1.02, 1.16]} material={inkMat}>
              <cylinderGeometry args={[0.055, 0.048, 0.34, 14]} />
            </mesh>

            <group position={[0, -0.34, 0]} rotation={[kneePitch, 0, 0]}>
              <mesh position={[0, -0.16, 0]} castShadow>
                <cylinderGeometry args={[0.048, 0.042, 0.32, 14]} />
                <meshStandardMaterial color="#1f2937" roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.16, 0]} scale={[1.16, 1.02, 1.16]} material={inkMat}>
                <cylinderGeometry args={[0.048, 0.042, 0.32, 14]} />
              </mesh>
              <group position={[0, -0.34, 0.05]}>
                <mesh scale={[0.9, 0.65, 1.55]} castShadow>
                  <sphereGeometry args={[0.085, 16, 12]} />
                  <meshStandardMaterial color="#181210" roughness={0.55} />
                </mesh>
                <mesh scale={[1.02, 0.76, 1.65]} material={inkMat}>
                  <sphereGeometry args={[0.085, 16, 12]} />
                </mesh>
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};
