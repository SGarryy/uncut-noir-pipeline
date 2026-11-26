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
  useDynamicCanvasTexture,
} from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [0.35, 1.48, 1.95],
    toPos: [1.55, 1.85, 3.65],
    fromTarget: [0.0, 1.38, 0.05],
    toTarget: [0.0, 1.45, -0.6],
    fov: 42,
  },
  lateral_truck: {
    fromPos: [-1.85, 1.72, 3.35],
    toPos: [1.85, 1.75, 3.35],
    fromTarget: [-0.2, 1.35, -0.4],
    toTarget: [0.2, 1.4, -0.5],
    fov: 43,
  },
  orbital_arc: {
    fromPos: [-2.15, 1.95, 3.25],
    toPos: [2.05, 1.78, 3.15],
    fromTarget: [0.0, 1.38, -0.4],
    toTarget: [0.0, 1.42, -0.4],
    fov: 44,
  },
  crane_drop: {
    fromPos: [1.2, 3.05, 4.15],
    toPos: [0.65, 1.65, 2.85],
    fromTarget: [0.0, 1.45, -0.5],
    toTarget: [0.0, 1.4, -0.2],
    fov: 43,
  },
  static_tripod: {
    fromPos: [1.15, 1.65, 3.05],
    toPos: [1.08, 1.64, 2.98],
    fromTarget: [0.0, 1.42, -0.4],
    toTarget: [0.0, 1.42, -0.4],
    fov: 42,
  },
};

function drawCourtDossierScreen(ctx: CanvasRenderingContext2D, _frame: number): void {
  const W = 768;
  const H = 432;
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.fillStyle = "#d97706";
  ctx.fillRect(18, 18, W - 36, 56);
  ctx.fillStyle = "#111827";
  ctx.font = "bold 24px monospace";
  ctx.fillText("TRIBUNAL CORRECTIONNEL DE PARIS", 38, 54);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px monospace";
  ctx.fillText("CASE: SOCIÉTÉ GÉNÉRALE", 42, 134);
  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 24px monospace";
  ctx.fillText("DEFENDANT: JÉRÔME KERVIEL", 42, 188);
  ctx.fillStyle = "#ef4444";
  ctx.font = "bold 30px monospace";
  ctx.fillText("DAMAGES: €4.9 BILLION ($7.2B)", 42, 260);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "20px monospace";
  ctx.fillText("CHARGES: BREACH OF TRUST & FORGERY", 42, 330);
}

export const FederalCourtroom3D: React.FC<SetProps> = ({
  pose,
  cameraMove,
}) => {
  const frame = useCurrentFrame();
  const oakTex = useMemo(
    () => createWoodFloorTexture("#7d4e2d", "#56321a", 3, 2),
    []
  );
  const docketTex = useDynamicCanvasTexture(768, 432, drawCourtDossierScreen, frame);
  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#1f1b18"]} />
      <fogExp2 attach="fog" args={["#1f1b18", 0.022]} />

      {/* Warm Skylight Beams + Wood Bounce */}
      <ambientLight intensity={0.62} color="#fef3c7" />
      <hemisphereLight args={["#f8fafc", "#7c4d25", 0.85]} />
      <directionalLight
        position={[3.5, 9.0, 4.5]}
        intensity={1.65}
        color="#fffbeb"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <spotLight
        position={[-1.5, 5.5, 1.5]}
        angle={0.48}
        penumbra={0.5}
        intensity={5.5}
        color="#fde68a"
        castShadow
      />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#c59664"
        grainHex="#9a6b3e"
        wallTrimColor="#4a2b13"
        backWallZ={-4.6}
        aoCenters={[
          [0, 0.92, 1.4, 0.6],
          [-0.25, 0.25, 0.45, 0.45],
          [0.95, 0.25, 0.45, 0.45],
        ]}
      />

      {/* Plaster Upper Wall + Honey-Oak Wainscoting */}
      <mesh position={[0, 3.3, -4.6]} receiveShadow>
        <planeGeometry args={[18, 6.8]} />
        <meshStandardMaterial color="#e5dacb" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.25, -4.55]} receiveShadow>
        <boxGeometry args={[18, 2.5, 0.12]} />
        <meshStandardMaterial map={oakTex} roughness={0.55} />
      </mesh>

      {/* Fluted Oak Pilasters & High Brass Court Emblem */}
      {[-4.2, -2.1, 2.1, 4.2].map((px) => (
        <mesh key={px} position={[px, 2.7, -4.4]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 5.4, 0.28]} />
          <meshStandardMaterial color="#683d1c" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 3.72, -4.48]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.48, 0.48, 0.08, 32]} />
        <meshStandardMaterial color="#d97706" metalness={0.75} roughness={0.28} />
      </mesh>

      {/* Raised Judge's Dais & Bench */}
      <group position={[0, 0, -2.75]}>
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <boxGeometry args={[4.8, 0.5, 2.1]} />
          <meshStandardMaterial map={oakTex} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.92, 0.72]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.95, 0.45]} />
          <meshStandardMaterial color="#593216" roughness={0.45} />
        </mesh>
        {/* Wooden Gavel */}
        <group position={[0.72, 1.43, 0.72]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.05, 16]} />
            <meshStandardMaterial color="#3b1f0d" />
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

        <Character3D
          pose="gesturing"
          phaseOffset={0.4}
          position={[0, 0.5, -0.05]}
          rotationY={0}
          scale={1.06}
          seated
          skinColor={SKIN_TONES.warm}
          suitColor="#111827"
          hairColor="#9ca3af"
          hairStyle="slick_back"
          isJudge
          expressionOverride="serious"
        />
      </group>

      {/* Defense Table + Brass Mics + Case Files + Telemetry Screen */}
      <group position={[0, 0, 0.95]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.1, 0.08, 0.94]} />
          <meshStandardMaterial map={oakTex} roughness={0.45} />
        </mesh>
        {[-1.35, 1.35].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.1, 0.74, 0.74]} />
            <meshStandardMaterial color="#5c3317" />
          </mesh>
        ))}

        {/* Two Brass Desk Microphones */}
        {[-0.42, 0.72].map((mx) => (
          <group key={mx} position={[mx, 0.79, -0.18]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.065, 0.075, 0.03, 14]} />
              <meshStandardMaterial color="#1f2937" metalness={0.5} />
            </mesh>
            <mesh position={[0, 0.14, 0]} rotation={[-0.35, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.28, 8]} />
              <meshStandardMaterial color="#d97706" metalness={0.78} roughness={0.25} />
            </mesh>
          </group>
        ))}

        {/* Stacked Case Files + Mug */}
        {[0, 0.03, 0.06].map((fy, i) => (
          <mesh key={fy} position={[-0.98, 0.8 + fy, -0.08]} rotation={[0, i * 0.14 - 0.1, 0]} castShadow>
            <boxGeometry args={[0.32, 0.026, 0.4]} />
            <meshStandardMaterial color={i === 1 ? "#fef3c7" : "#f8fafc"} roughness={0.86} />
          </mesh>
        ))}
        <LatheCoffeeMug position={[1.12, 0.78, -0.12]} color="#e2e8f0" />

        {/* Court Evidence Display Monitor on right corner */}
        <Beveled3DScreen
          texture={docketTex}
          width={0.76}
          height={0.43}
          position={[1.18, 1.08, 0.16]}
          rotation={[0, -0.45, 0]}
          withStand
        />
      </group>

      <ErgonomicChair position={[-0.45, 0, 0.25]} rotationY={-0.12} />
      <Character3D
        pose={pose}
        phaseOffset={0.1}
        position={[-0.45, 0, 0.25]}
        rotationY={-0.12}
        seated
        skinColor={SKIN_TONES.fair}
        suitColor="#1e293b"
        tieColor="#475569"
        hairColor="#241914"
        hairStyle="swoop"
        expressionOverride="serious"
      />

      {/* Defense Counsel beside Kerviel (1.3m spacing so arms stay clear) */}
      <ErgonomicChair position={[0.85, 0, 0.25]} rotationY={-0.25} />
      <Character3D
        pose="gesturing"
        phaseOffset={1.3}
        position={[0.85, 0, 0.25]}
        rotationY={-0.25}
        seated
        skinColor={SKIN_TONES.deep}
        suitColor="#111827"
        tieColor="#e2e8f0"
        hairColor="#181210"
        hairStyle="textured_crop"
      />
    </>
  );
};
