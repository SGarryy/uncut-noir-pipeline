import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CharacterPose, FaceExpression } from "../types";
import {
  INK_HEX,
  SKIN_TONES,
  createFaceDecalTexture,
  createHairStrandTexture,
} from "./materials";

export type BenchmarkAction = "frantic_typing" | "phone_call" | "coffee_mug";
export type HairStyle = "swoop" | "parted" | "slick_back" | "textured_crop";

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
  benchmarkAction?: BenchmarkAction;
  phaseOffset?: number;
  hairStyle?: HairStyle;
  inkOutline?: boolean;
  roughnessScale?: number;
}

function resolveExpression(
  pose: CharacterPose,
  override?: FaceExpression,
  benchmarkAction?: BenchmarkAction
): FaceExpression {
  if (override) {
    return override;
  }
  if (benchmarkAction === "frantic_typing") {
    return "focused";
  }
  if (benchmarkAction === "phone_call") {
    return "serious";
  }
  if (benchmarkAction === "coffee_mug") {
    return "neutral";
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
  hairColor = "#241914",
  skinColor = SKIN_TONES.fair,
  isJudge = false,
  expressionOverride,
  benchmarkAction,
  phaseOffset = 0,
  hairStyle = "parted",
  inkOutline = false,
  roughnessScale = 1.05,
}) => {
  const frame = useCurrentFrame();
  const expression = resolveExpression(pose, expressionOverride, benchmarkAction);
  const blinkPhase = Math.floor(frame + phaseOffset * 30) % 97;
  const isBlinking = blinkPhase >= 93;

  const faceTexture = useMemo(
    () => createFaceDecalTexture(expression, isBlinking),
    [expression, isBlinking]
  );

  const hairTexture = useMemo(
    () => createHairStrandTexture(hairColor),
    [hairColor]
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

  const mugGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.045, 0.0),
      new THREE.Vector2(0.048, 0.01),
      new THREE.Vector2(0.048, 0.105),
      new THREE.Vector2(0.042, 0.105),
      new THREE.Vector2(0.04, 0.015),
      new THREE.Vector2(0.0, 0.015),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  const inkMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: INK_HEX,
        side: THREE.BackSide,
      }),
    []
  );

  const t = frame / 30 + phaseOffset;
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

  let paceOffsetX = 0;
  let paceOffsetZ = 0;
  let leftLegStride = 0;
  let rightLegStride = 0;

  if (benchmarkAction === "frantic_typing") {
    torsoPitch = 0.24;
    torsoYaw = Math.sin(t * 2.2) * 0.04;
    headPitch = 0.12 + Math.sin(t * 4.5) * 0.04;
    headYaw = Math.sin(t * 1.9) * 0.26;
    leftShoulderX = -0.96 + Math.sin(t * 22) * 0.11;
    leftShoulderZ = 0.12;
    leftElbowX = -0.92 + Math.cos(t * 24) * 0.14;
    rightShoulderX = -0.96 + Math.cos(t * 22) * 0.11;
    rightShoulderZ = -0.12;
    rightElbowX = -0.92 + Math.sin(t * 24) * 0.14;
  } else if (benchmarkAction === "phone_call") {
    paceOffsetX = Math.sin(t * 1.25) * 0.12;
    paceOffsetZ = Math.cos(t * 0.9) * 0.08;
    leftLegStride = Math.sin(t * 2.5) * 0.14;
    rightLegStride = -Math.sin(t * 2.5) * 0.14;

    torsoPitch = 0.03;
    torsoYaw = Math.sin(t * 1.1) * 0.12;
    headPitch = -0.02 + Math.sin(t * 3.2) * 0.05;
    headYaw = -0.1 + Math.sin(t * 1.5) * 0.14;
    headRoll = -0.06;

    leftShoulderX = -0.45 + Math.sin(t * 3.5) * 0.14;
    leftShoulderZ = 0.28;
    leftElbowX = -0.78 + Math.cos(t * 4.2) * 0.14;

    rightShoulderX = -0.52;
    rightShoulderZ = -1.55;
    rightElbowX = -0.42;
    rightElbowZ = -1.85;
  } else if (benchmarkAction === "coffee_mug") {
    const sipWave = Math.max(0, Math.sin(t * 1.4));
    torsoPitch = 0.1;
    headPitch = 0.14 - sipWave * 0.12;
    headYaw = 0.12 + Math.sin(t * 0.9) * 0.12;

    leftShoulderX = -0.82 + Math.sin(t * 2.8) * 0.05;
    leftShoulderZ = 0.15;
    leftElbowX = -0.88;

    rightShoulderX = -0.78 - sipWave * 0.38;
    rightShoulderZ = -0.18 + sipWave * 0.12;
    rightElbowX = -0.85 - sipWave * 0.45;
  } else if (pose === "typing") {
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
  const thighPitchBase = seated ? -1.42 : 0.04;
  const kneePitch = seated ? 1.44 : 0.05;
  const clayRough = (base: number) => Math.min(0.98, base * roughnessScale);

  return (
    <group
      position={[
        position[0] + paceOffsetX,
        position[1],
        position[2] + paceOffsetZ,
      ]}
      rotation={[0, rotationY, 0]}
      scale={[scale, scale, scale]}
    >
      <group position={[0, hipHeight + breathe, 0]}>
        <group rotation={[torsoPitch, torsoYaw, 0]}>
          {/* Pear/Bean Suit Torso */}
          <mesh geometry={torsoGeometry} scale={[1.05, 1, 0.88]} castShadow receiveShadow>
            <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
          </mesh>
          {inkOutline && (
            <mesh geometry={torsoGeometry} scale={[1.095, 1.03, 0.92]} material={inkMat} />
          )}

          {/* Shirt Collar + Tie or Judge Jabot */}
          <mesh position={[0, 0.68, 0.15]} rotation={[0.28, 0, 0]} castShadow>
            <boxGeometry args={[0.16, 0.1, 0.08]} />
            <meshStandardMaterial color="#f8fafc" roughness={clayRough(0.6)} />
          </mesh>
          {isJudge ? (
            <mesh position={[0, 0.52, 0.24]} rotation={[0.18, 0, 0]} castShadow>
              <boxGeometry args={[0.13, 0.28, 0.03]} />
              <meshStandardMaterial color="#f8fafc" roughness={clayRough(0.6)} />
            </mesh>
          ) : (
            <group position={[0, 0.54, 0.27]} rotation={[0.14, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.065, 0.28, 0.025]} />
                <meshStandardMaterial color={tieColor} roughness={clayRough(0.55)} />
              </mesh>
              <mesh position={[0, -0.15, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.042, 0.07, 4]} />
                <meshStandardMaterial color={tieColor} roughness={clayRough(0.55)} />
              </mesh>
            </group>
          )}

          {/* Neck + Articulated 3D Head with Warm Natural Skin + Sculpted Hair & Sideburns */}
          <group position={[0, 0.72, 0.02]} rotation={[headPitch, headYaw, headRoll]}>
            <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.075, 0.088, 0.2, 16]} />
              <meshStandardMaterial color={skinColor} roughness={clayRough(0.76)} />
            </mesh>

            {/* 3D Head */}
            <group position={[0, 0.37, 0]}>
              <mesh scale={[1.04, 0.98, 0.96]} castShadow receiveShadow>
                <sphereGeometry args={[0.31, 36, 28]} />
                <meshStandardMaterial color={skinColor} roughness={clayRough(0.78)} />
              </mesh>
              {inkOutline && (
                <mesh scale={[1.088, 1.028, 1.008]} material={inkMat}>
                  <sphereGeometry args={[0.31, 36, 28]} />
                </mesh>
              )}

              {/* Subtle 3D Ears */}
              {[-0.31, 0.31].map((ex) => (
                <mesh
                  key={ex}
                  position={[ex, -0.02, -0.02]}
                  scale={[0.35, 0.72, 0.52]}
                  castShadow
                >
                  <sphereGeometry args={[0.08, 12, 10]} />
                  <meshStandardMaterial color={skinColor} roughness={clayRough(0.78)} />
                </mesh>
              ))}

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

              {/* Sculpted Textured Hair Crown + Nape Back + Sideburns */}
              <mesh
                position={[0, 0.07, -0.05]}
                rotation={[-0.26, 0, 0]}
                scale={[1.07, 0.98, 1.02]}
                castShadow
                receiveShadow
              >
                <sphereGeometry
                  args={[0.318, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54]}
                />
                <meshStandardMaterial
                  map={hairTexture}
                  roughness={clayRough(0.72)}
                />
              </mesh>

              {/* Nape & Rear Skull Hair Taper */}
              <mesh
                position={[0, -0.05, -0.22]}
                rotation={[0.22, 0, 0]}
                scale={[1.02, 0.95, 0.52]}
                castShadow
              >
                <sphereGeometry args={[0.27, 24, 16]} />
                <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
              </mesh>

              {/* Sculpted Temple Sideburns (Left & Right) */}
              {[-0.295, 0.295].map((sx, idx) => (
                <mesh
                  key={idx}
                  position={[sx, 0.02, 0.055]}
                  rotation={[0.12, 0, idx === 0 ? 0.14 : -0.14]}
                  scale={[0.42, 1.0, 0.65]}
                  castShadow
                >
                  <capsuleGeometry args={[0.048, 0.13, 6, 10]} />
                  <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
                </mesh>
              ))}

              {/* Sculpted Hairline Locks by Style */}
              {hairStyle === "swoop" && (
                <>
                  <mesh
                    position={[0.05, 0.25, 0.15]}
                    rotation={[0.38, 0.24, -0.22]}
                    scale={[1.45, 0.68, 0.95]}
                    castShadow
                  >
                    <sphereGeometry args={[0.115, 18, 14]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
                  </mesh>
                  <mesh
                    position={[-0.12, 0.21, 0.17]}
                    rotation={[0.45, -0.22, 0.28]}
                    scale={[1.05, 0.52, 0.8]}
                    castShadow
                  >
                    <sphereGeometry args={[0.09, 16, 12]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
                  </mesh>
                </>
              )}
              {hairStyle === "parted" && (
                <>
                  <mesh
                    position={[-0.12, 0.23, 0.14]}
                    rotation={[0.35, -0.2, 0.36]}
                    scale={[1.22, 0.64, 0.95]}
                    castShadow
                  >
                    <sphereGeometry args={[0.11, 16, 12]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
                  </mesh>
                  <mesh
                    position={[0.14, 0.21, 0.12]}
                    rotation={[0.32, 0.2, -0.34]}
                    scale={[1.02, 0.58, 0.9]}
                    castShadow
                  >
                    <sphereGeometry args={[0.095, 16, 12]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.72)} />
                  </mesh>
                </>
              )}
              {hairStyle === "slick_back" && (
                <>
                  <mesh
                    position={[0, 0.24, 0.06]}
                    rotation={[-0.25, 0, 0]}
                    scale={[1.25, 0.62, 1.3]}
                    castShadow
                  >
                    <sphereGeometry args={[0.12, 16, 12]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.66)} />
                  </mesh>
                  <mesh
                    position={[0, 0.16, -0.17]}
                    rotation={[-0.55, 0, 0]}
                    scale={[1.15, 0.72, 1.25]}
                    castShadow
                  >
                    <sphereGeometry args={[0.14, 16, 12]} />
                    <meshStandardMaterial map={hairTexture} roughness={clayRough(0.66)} />
                  </mesh>
                </>
              )}
              {hairStyle === "textured_crop" && (
                <>
                  {[-0.12, -0.02, 0.08, 0.16].map((lx, idx) => (
                    <mesh
                      key={idx}
                      position={[lx, 0.22 - Math.abs(lx) * 0.2, 0.16]}
                      rotation={[0.45, lx * 1.2, 0]}
                      scale={[0.85, 0.55, 0.8]}
                      castShadow
                    >
                      <sphereGeometry args={[0.075, 12, 10]} />
                      <meshStandardMaterial map={hairTexture} roughness={clayRough(0.74)} />
                    </mesh>
                  ))}
                </>
              )}
            </group>
          </group>

          {/* Left Articulated Arm */}
          <group
            position={[0.29, 0.63, 0.02]}
            rotation={[leftShoulderX, 0, leftShoulderZ]}
          >
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.055, 14, 12]} />
              <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
            </mesh>
            <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
            </mesh>
            {inkOutline && (
              <mesh position={[0, -0.17, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              </mesh>
            )}

            <group position={[0, -0.34, 0]} rotation={[leftElbowX, 0, leftElbowZ]}>
              <mesh castShadow receiveShadow>
                <sphereGeometry args={[0.044, 12, 10]} />
                <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
              </mesh>
              <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
              </mesh>
              {inkOutline && (
                <mesh position={[0, -0.15, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                  <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                </mesh>
              )}
              <group position={[0, -0.33, 0.01]}>
                <mesh scale={[0.92, 1.18, 0.72]} castShadow receiveShadow>
                  <sphereGeometry args={[0.072, 16, 14]} />
                  <meshStandardMaterial color={skinColor} roughness={clayRough(0.76)} />
                </mesh>
                <mesh position={[-0.055, 0.02, 0.03]} rotation={[0, 0, 0.5]} castShadow>
                  <capsuleGeometry args={[0.02, 0.035, 6, 8]} />
                  <meshStandardMaterial color={skinColor} roughness={clayRough(0.76)} />
                </mesh>
              </group>
            </group>
          </group>

          {/* Right Articulated Arm */}
          <group
            position={[-0.29, 0.63, 0.02]}
            rotation={[rightShoulderX, 0, rightShoulderZ]}
          >
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[0.055, 14, 12]} />
              <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
            </mesh>
            <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
            </mesh>
            {inkOutline && (
              <mesh position={[0, -0.17, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                <cylinderGeometry args={[0.046, 0.042, 0.34, 14]} />
              </mesh>
            )}

            <group position={[0, -0.34, 0]} rotation={[rightElbowX, 0, rightElbowZ]}>
              <mesh castShadow receiveShadow>
                <sphereGeometry args={[0.044, 12, 10]} />
                <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
              </mesh>
              <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                <meshStandardMaterial color={suitColor} roughness={clayRough(0.75)} />
              </mesh>
              {inkOutline && (
                <mesh position={[0, -0.15, 0]} scale={[1.18, 1.03, 1.18]} material={inkMat}>
                  <cylinderGeometry args={[0.04, 0.036, 0.3, 14]} />
                </mesh>
              )}
              <group position={[0, -0.33, 0.01]}>
                <mesh scale={[0.92, 1.18, 0.72]} castShadow receiveShadow>
                  <sphereGeometry args={[0.072, 16, 14]} />
                  <meshStandardMaterial color={skinColor} roughness={clayRough(0.76)} />
                </mesh>
                <mesh position={[0.055, 0.02, 0.03]} rotation={[0, 0, -0.5]} castShadow>
                  <capsuleGeometry args={[0.02, 0.035, 6, 8]} />
                  <meshStandardMaterial color={skinColor} roughness={clayRough(0.76)} />
                </mesh>

                {benchmarkAction === "phone_call" && (
                  <group position={[0.04, -0.02, 0.03]} rotation={[0.2, 0.4, 0.1]}>
                    <mesh castShadow>
                      <boxGeometry args={[0.068, 0.145, 0.012]} />
                      <meshStandardMaterial
                        color="#0f172a"
                        metalness={0.65}
                        roughness={0.3}
                      />
                    </mesh>
                    <mesh position={[0, 0, -0.007]}>
                      <planeGeometry args={[0.058, 0.13]} />
                      <meshStandardMaterial
                        color="#38bdf8"
                        emissive="#0284c7"
                        emissiveIntensity={0.6}
                      />
                    </mesh>
                  </group>
                )}

                {benchmarkAction === "coffee_mug" && (
                  <group position={[0.02, -0.04, 0.06]} rotation={[1.35, 0, 0]}>
                    <mesh geometry={mugGeo} castShadow receiveShadow>
                      <meshStandardMaterial color="#f59e0b" roughness={0.35} />
                    </mesh>
                    <mesh position={[0.048, 0.055, 0]} rotation={[0, 0, -Math.PI / 2]}>
                      <torusGeometry args={[0.026, 0.008, 8, 16, Math.PI]} />
                      <meshStandardMaterial color="#f59e0b" roughness={0.35} />
                    </mesh>
                    <mesh position={[0, 0.092, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[0.038, 14]} />
                      <meshStandardMaterial color="#3b1f0e" roughness={0.2} />
                    </mesh>
                  </group>
                )}
              </group>
            </group>
          </group>
        </group>

        {/* Left & Right Articulated Legs + Shoes */}
        {[-0.14, 0.14].map((hipX, legIdx) => (
          <group
            key={legIdx}
            position={[hipX, 0.04, 0]}
            rotation={[
              thighPitchBase + (legIdx === 0 ? leftLegStride : rightLegStride),
              0,
              0,
            ]}
          >
            <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.055, 0.048, 0.34, 14]} />
              <meshStandardMaterial color="#1f2937" roughness={clayRough(0.75)} />
            </mesh>
            <group position={[0, -0.34, 0]} rotation={[kneePitch, 0, 0]}>
              <mesh position={[0, -0.16, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.048, 0.042, 0.32, 14]} />
                <meshStandardMaterial color="#1f2937" roughness={clayRough(0.75)} />
              </mesh>
              <group position={[0, -0.34, 0.05]}>
                <mesh scale={[0.9, 0.65, 1.55]} castShadow receiveShadow>
                  <sphereGeometry args={[0.085, 16, 12]} />
                  <meshStandardMaterial color="#181210" roughness={clayRough(0.6)} />
                </mesh>
              </group>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
};
