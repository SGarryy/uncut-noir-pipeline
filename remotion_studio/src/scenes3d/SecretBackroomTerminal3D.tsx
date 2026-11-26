import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { Character3D } from "./Character3D";
import { SKIN_TONES, createWoodFloorTexture } from "./materials";
import {
  Beveled3DScreen,
  DeskLamp,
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
    fromPos: [0.3, 1.25, 0.45],
    toPos: [1.55, 1.55, 2.25],
    fromTarget: [0.0, 1.08, -0.78],
    toTarget: [0.0, 1.12, -0.4],
    fov: 40,
  },
  lateral_truck: {
    fromPos: [-1.45, 1.56, 2.15],
    toPos: [1.55, 1.58, 2.15],
    fromTarget: [0.0, 1.15, -0.3],
    toTarget: [0.2, 1.18, -0.35],
    fov: 42,
  },
  orbital_arc: {
    fromPos: [-1.65, 1.65, -1.65],
    toPos: [-0.85, 1.58, -1.25],
    fromTarget: [0.35, 1.08, 0.55],
    toTarget: [0.42, 1.08, 0.6],
    fov: 44,
  },
  crane_drop: {
    fromPos: [2.1, 2.65, 2.85],
    toPos: [1.25, 1.52, 2.1],
    fromTarget: [0.0, 1.15, -0.3],
    toTarget: [0.0, 1.18, -0.2],
    fov: 42,
  },
  static_tripod: {
    fromPos: [-1.25, 1.55, 2.25],
    toPos: [-1.18, 1.55, 2.18],
    fromTarget: [0.05, 1.18, -0.3],
    toTarget: [0.05, 1.18, -0.3],
    fov: 41,
  },
};

function drawFakeEmailScreen(
  ctx: CanvasRenderingContext2D,
  frame: number,
  variant: "email" | "confirm"
): void {
  const W = 1024;
  const H = 576;
  ctx.fillStyle = "#0b111e";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = variant === "email" ? "#f59e0b" : "#ef4444";
  ctx.fillRect(0, 66, W, 4);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 26px monospace";
  ctx.fillText(
    variant === "email"
      ? "INTERNAL COMPLIANCE // CONFIRMATION MAIL"
      : "BACKOFFICE OVERRIDE // HEDGE LEDGER",
    32,
    43
  );

  ctx.strokeStyle = variant === "email" ? "#f59e0b" : "#ef4444";
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 96, W - 64, 444);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "22px monospace";
  ctx.fillText("FROM:   confirmations@click-options-eu.net [FORGED]", 60, 148);
  ctx.fillText("TO:     compliance-audit@socgen-paris.fr", 60, 188);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 28px monospace";
  ctx.fillText("COUNTERPARTY: CLICK OPTIONS // HEDGED: €49.9B", 60, 250);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "23px monospace";
  ctx.fillText("STATUS: MATCHED OFFSET TRADE #77419-A", 60, 310);
  ctx.fillText("NET EXPOSURE REPORTED TO RISK DESK: €0.00", 60, 352);

  const pulse = Math.floor(frame / 10) % 2 === 0;
  ctx.fillStyle = pulse ? "#dc2626" : "#b45309";
  ctx.fillRect(60, 412, 460, 64);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px monospace";
  ctx.fillText(
    variant === "email" ? "FORGERY BYPASS: VERIFIED" : "AUDIT TRAIL OVERRIDDEN",
    84,
    453
  );
}

export const SecretBackroomTerminal3D: React.FC<SetProps> = ({
  pose,
  cameraMove,
}) => {
  const frame = useCurrentFrame();
  const stepBucket = Math.floor(frame / 12);

  const deskTex = useMemo(
    () => createWoodFloorTexture("#966943", "#6d4829", 2, 1),
    []
  );
  const emailTex = useDynamicCanvasTexture(
    1024,
    576,
    (ctx, f) => drawFakeEmailScreen(ctx, f, "email"),
    frame
  );
  const confirmTex = useDynamicCanvasTexture(
    1024,
    576,
    (ctx, f) => drawFakeEmailScreen(ctx, f, "confirm"),
    frame
  );

  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#141e2e"]} />
      <fogExp2 attach="fog" args={["#141e2e", 0.026]} />

      <ambientLight intensity={0.55} color="#cbd5e1" />
      <hemisphereLight args={["#60a5fa", "#334155", 0.72]} />
      <directionalLight
        position={[-3.5, 6.2, 4.2]}
        intensity={1.45}
        color="#fef3c7"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-1.0, 1.5, -0.35]} intensity={3.8} color="#F59E0B" distance={7.5} castShadow />
      <pointLight position={[2.2, 2.0, -2.5]} intensity={2.4} color="#38BDF8" distance={7} />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#7b5d42"
        grainHex="#5a402a"
        wallTrimColor="#1e293b"
        backWallZ={-4.1}
        aoCenters={[
          [0, -0.55, 1.4, 0.65],
          [-0.15, 0.38, 0.45, 0.45],
          [1.45, 0.1, 0.42, 0.42],
        ]}
      />

      {/* Slate Compliance Room Walls */}
      <mesh position={[0, 2.4, -4.1]} receiveShadow>
        <planeGeometry args={[16, 5.2]} />
        <meshStandardMaterial color="#24354a" roughness={0.86} />
      </mesh>
      <mesh position={[-5.2, 2.4, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[14, 5.2]} />
        <meshStandardMaterial color="#1f2e40" roughness={0.86} />
      </mesh>

      {/* Risk Control File Shelf */}
      <group position={[-2.6, 0, -3.55]}>
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 2.8, 0.48]} />
          <meshStandardMaterial color="#684327" roughness={0.62} />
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

      {/* Backroom Audit Server Rack */}
      <group position={[2.4, 0, -3.35]}>
        <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 2.9, 0.85]} />
          <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
        </mesh>
        {[0.55, 0.95, 1.35, 1.75, 2.15].map((ry, idx) => (
          <group key={ry} position={[0, ry, 0.44]}>
            <mesh>
              <boxGeometry args={[0.92, 0.22, 0.03]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[-0.32, 0, 0.02]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial color={(stepBucket + idx) % 2 === 0 ? "#22c55e" : "#f59e0b"} />
            </mesh>
            <mesh position={[-0.22, 0, 0.02]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshBasicMaterial color={(stepBucket + idx) % 3 === 0 ? "#ef4444" : "#38bdf8"} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Hero Compliance Workstation */}
      <group position={[0, 0, -0.58]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.08, 0.98]} />
          <meshStandardMaterial map={deskTex} roughness={0.52} />
        </mesh>
        {[-1.14, 1.14].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.08, 0.74, 0.82]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}

        <DeskLamp position={[-1.08, 0.78, -0.2]} />

        {/* Dual Forged Counterparty Email 3D Monitors */}
        <Beveled3DScreen
          texture={emailTex}
          width={0.86}
          height={0.48}
          position={[-0.48, 1.12, -0.18]}
          rotation={[0, 0.22, 0]}
          withStand
        />
        <Beveled3DScreen
          texture={confirmTex}
          width={0.86}
          height={0.48}
          position={[0.48, 1.12, -0.18]}
          rotation={[0, -0.22, 0]}
          withStand
        />

        {/* 3D Stack of Forged Counterparty Folders & Mug */}
        {[0, 0.032, 0.064, 0.096].map((fy, idx) => (
          <mesh
            key={fy}
            position={[0.85, 0.8 + fy, 0.2]}
            rotation={[0, idx * 0.16 - 0.15, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.28, 0.026, 0.36]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#fef3c7" : "#fca5a5"} roughness={0.86} />
          </mesh>
        ))}
        <LatheCoffeeMug position={[-0.68, 0.78, 0.24]} color="#f59e0b" />
      </group>

      <ErgonomicChair position={[-0.15, 0, 0.38]} rotationY={Math.PI - 0.12} />
      <Character3D
        pose={pose}
        benchmarkAction={pose === "typing" ? "frantic_typing" : undefined}
        phaseOffset={0.15}
        position={[-0.15, 0, 0.38]}
        rotationY={Math.PI - 0.12}
        seated
        skinColor={SKIN_TONES.fair}
        suitColor="#1e293b"
        tieColor="#f59e0b"
        hairColor="#241914"
        hairStyle="swoop"
      />

      {/* Compliance Auditor inspecting forged folders */}
      <Character3D
        pose="pointing"
        phaseOffset={0.95}
        position={[1.55, 0, 0.05]}
        rotationY={-0.72}
        seated={false}
        skinColor={SKIN_TONES.deep}
        suitColor="#334155"
        tieColor="#38bdf8"
        hairColor="#181210"
        hairStyle="textured_crop"
      />
    </>
  );
};
