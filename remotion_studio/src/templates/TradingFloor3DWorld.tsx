import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import type { CameraAngle, Shot } from "../types";
import { HudBadge, NOIR_EASE } from "../utils/motion";
import {
  createFloorTexture,
  createMonitorTexture,
  createServerRackTexture,
  createSkylineTexture,
  createWallBoardTexture,
} from "../utils/proceduralTextures";
import { createTraderTexture } from "../utils/traderSprite";

interface CameraKeyframe {
  posFrom: [number, number, number];
  posTo: [number, number, number];
  lookFrom: [number, number, number];
  lookTo: [number, number, number];
  fov: number;
}

const CAMERA_PRESETS: Record<CameraAngle, CameraKeyframe> = {
  wide_establishing: {
    posFrom: [-3.5, 2.35, 5.1],
    posTo: [-2.6, 2.15, 4.2],
    lookFrom: [0.35, 1.45, -2.2],
    lookTo: [0.35, 1.4, -1.9],
    fov: 46,
  },
  ots_terminal: {
    posFrom: [1.38, 1.62, -1.48],
    posTo: [1.12, 1.54, -1.18],
    lookFrom: [-0.35, 1.12, 0.08],
    lookTo: [-0.42, 1.08, 0.12],
    fov: 42,
  },
  closeup_reaction: {
    posFrom: [0.68, 1.54, 1.25],
    posTo: [0.58, 1.5, 0.85],
    lookFrom: [0.52, 1.42, -0.52],
    lookTo: [0.52, 1.44, -0.52],
    fov: 35,
  },
  low_angle_racks: {
    posFrom: [1.5, 0.6, -2.1],
    posTo: [1.9, 0.72, -2.7],
    lookFrom: [4.2, 1.85, -5.8],
    lookTo: [4.2, 2.0, -5.8],
    fov: 44,
  },
  whip_loss_counter: {
    posFrom: [0.15, 2.25, 1.8],
    posTo: [0.15, 2.8, -1.8],
    lookFrom: [0.15, 2.65, -6.7],
    lookTo: [0.15, 2.95, -6.7],
    fov: 42,
  },
};

const CameraRig: React.FC<{
  angle: CameraAngle;
  localProgress: number;
}> = ({ angle, localProgress }) => {
  const { camera } = useThree();
  const preset = CAMERA_PRESETS[angle];
  const px = interpolate(localProgress, [0, 1], [preset.posFrom[0], preset.posTo[0]]);
  const py = interpolate(localProgress, [0, 1], [preset.posFrom[1], preset.posTo[1]]);
  const pz = interpolate(localProgress, [0, 1], [preset.posFrom[2], preset.posTo[2]]);
  const lx = interpolate(localProgress, [0, 1], [preset.lookFrom[0], preset.lookTo[0]]);
  const ly = interpolate(localProgress, [0, 1], [preset.lookFrom[1], preset.lookTo[1]]);
  const lz = interpolate(localProgress, [0, 1], [preset.lookFrom[2], preset.lookTo[2]]);

  camera.position.set(px, py, pz);
  camera.lookAt(lx, ly, lz);
  if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
    const pCam = camera as THREE.PerspectiveCamera;
    if (pCam.fov !== preset.fov) {
      pCam.fov = preset.fov;
      pCam.updateProjectionMatrix();
    }
  }
  return null;
};

const SKYLINE_BUILDINGS = Array.from({ length: 18 }, (_, idx) => ({
  id: idx,
  x: -16 + idx * 1.9,
  z: -13.5 - (idx % 4) * 2.8,
  w: 1.55 + (idx % 3) * 0.3,
  h: 6.8 + ((idx * 5) % 8),
  d: 1.8,
}));

const TradingDeskCluster: React.FC<{
  position: [number, number, number];
  monitorTex: THREE.CanvasTexture;
  isHero?: boolean;
}> = ({ position, monitorTex, isHero = false }) => (
  <group position={position}>
    {/* Desk tabletop */}
    <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.7, 0.06, 0.96]} />
      <meshStandardMaterial color="#334155" roughness={0.48} metalness={0.25} />
    </mesh>
    {/* Desk legs */}
    {[-1.2, 1.2].map((lx, idx) => (
      <mesh key={idx} position={[lx, 0.37, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.08, 0.74, 0.82]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
      </mesh>
    ))}

    {/* U-wrap Multi-Monitor Cluster: glowing screens visible from both front (+Z) and OTS (-Z) */}
    {[
      { x: -0.92, z: -0.02, ry: 0.62 },
      { x: -0.35, z: 0.14, ry: Math.PI - 0.18 },
      { x: 1.04, z: 0.06, ry: -0.58 },
    ].map((m, idx) => (
      <group key={idx} position={[m.x, 1.02, m.z]} rotation={[0, m.ry, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.36, 0.03]} />
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.52, 0.32]} />
          <meshStandardMaterial
            map={monitorTex}
            emissive="#ffffff"
            emissiveMap={monitorTex}
            emissiveIntensity={isHero ? 1.45 : 0.85}
          />
        </mesh>
      </group>
    ))}

    {/* Warm Desk Lamp */}
    {isHero ? (
      <group position={[-1.16, 0.77, -0.22]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.04, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.46, 12]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.08, 0.46, 0.04]} rotation={[0.2, 0, -0.35]}>
          <coneGeometry args={[0.14, 0.18, 16]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#ffb36b"
            emissiveIntensity={1.65}
          />
        </mesh>
      </group>
    ) : null}
  </group>
);

const SceneWorld: React.FC<{
  shot: Shot;
  frame: number;
  localFrame: number;
  beatDuration: number;
  totalProgress: number;
}> = ({ shot, frame, localFrame, beatDuration, totalProgress }) => {
  const localProgress = interpolate(
    localFrame,
    [0, Math.max(2, beatDuration - 1)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const stepBucket = Math.floor(frame / 6);
  const blinkMod = frame % 54;
  const isBlinking = blinkMod >= 0 && blinkMod <= 3;

  const floorTex = useMemo(() => createFloorTexture(), []);
  const skylineTextures = useMemo(
    () => [0, 1, 2, 3].map((s) => createSkylineTexture(s + 1)),
    []
  );
  const monitorTex = useMemo(
    () => createMonitorTexture(shot.screen_state, stepBucket),
    [shot.screen_state, stepBucket]
  );
  const wallBoardTex = useMemo(
    () => createWallBoardTexture(shot.screen_state, totalProgress),
    [shot.screen_state, Math.round(totalProgress * 20)]
  );
  const rackTextures = useMemo(
    () => [0, 1, 2].map((s) => createServerRackTexture(stepBucket, s * 13)),
    [stepBucket]
  );
  const traderTex = useMemo(
    () => createTraderTexture(shot.character_action, isBlinking, Math.floor(frame / 4)),
    [shot.character_action, isBlinking, Math.floor(frame / 4)]
  );

  const isAlert =
    shot.screen_state === "margin_call" || shot.screen_state === "loss_counter";
  const alarmIntensity = isAlert ? 16 + Math.sin(frame * 0.45) * 10 : 3;
  const traderBob =
    shot.character_action === "frantic_keystrokes"
      ? Math.sin(frame * 0.8) * 0.02
      : Math.sin(frame * 0.25) * 0.008;
  const traderZ =
    shot.character_action === "shocked_lean_back" ? -0.68 : -0.54;

  return (
    <>
      <color attach="background" args={["#0b1220"]} />
      <fogExp2 attach="fog" args={["#0b1220", 0.02]} />

      <CameraRig angle={shot.camera_angle} localProgress={localProgress} />

      {/* Balanced Trading Floor 3-Point + Hemisphere Lighting */}
      <ambientLight intensity={0.85} color="#475569" />
      <hemisphereLight args={["#64748b", "#0f172a", 0.95]} />
      <pointLight
        position={[-0.9, 1.5, -0.05]}
        intensity={22}
        distance={9}
        color="#ffb36b"
        castShadow
      />
      <spotLight
        position={[3.8, 4.4, -2.5]}
        angle={0.7}
        penumbra={0.75}
        intensity={55}
        color="#2dd4bf"
      />
      <spotLight
        position={[0.2, 5.4, 2.2]}
        angle={0.62}
        penumbra={0.85}
        intensity={46}
        color="#93c5fd"
        castShadow
      />
      <pointLight
        position={[2.4, 3.2, -5.6]}
        intensity={alarmIntensity}
        distance={14}
        color="#ef4444"
      />

      {/* Polished dark floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[36, 32]} />
        <meshStandardMaterial
          map={floorTex}
          metalness={0.55}
          roughness={0.28}
        />
      </mesh>

      {/* Panoramic Back Window Wall: lower wainscoting + open window mullions revealing night skyline */}
      <mesh position={[0, 0.55, -7.2]} receiveShadow>
        <boxGeometry args={[26, 1.1, 0.25]} />
        <meshStandardMaterial color="#162033" roughness={0.65} metalness={0.25} />
      </mesh>
      {[-7.5, -3.4, 3.4, 7.5].map((px, idx) => (
        <mesh key={idx} position={[px, 3.6, -7.1]} castShadow>
          <boxGeometry args={[0.42, 7.2, 0.42]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 6.4, -7.1]}>
        <boxGeometry args={[26, 0.45, 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.4} />
      </mesh>

      {/* Giant Red/Teal Wall Loss Counter Display (cleanly framed between pillars at -3.4 and +3.4) */}
      <group position={[0.15, 2.95, -6.85]}>
        <mesh>
          <boxGeometry args={[4.6, 1.3, 0.12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <planeGeometry args={[4.4, 1.12]} />
          <meshStandardMaterial
            map={wallBoardTex}
            emissive="#ffffff"
            emissiveMap={wallBoardTex}
            emissiveIntensity={1.45}
          />
        </mesh>
      </group>

      {/* Glowing Night City Skyline outside panoramic windows */}
      {SKYLINE_BUILDINGS.map((b) => {
        const tex = skylineTextures[b.id % skylineTextures.length];
        return (
          <mesh key={b.id} position={[b.x, b.h / 2 - 0.3, b.z]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={0.95}
              roughness={0.5}
            />
          </mesh>
        );
      })}

      {/* 3D Server Racks with Blinking LEDs */}
      {[3.4, 4.3, 5.2].map((rx, idx) => (
        <group key={idx} position={[rx, 1.45, -5.8]} rotation={[0, -0.22, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 2.9, 0.9]} />
            <meshStandardMaterial color="#141e30" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.46]}>
            <planeGeometry args={[0.7, 2.75]} />
            <meshStandardMaterial
              map={rackTextures[idx]}
              emissive="#ffffff"
              emissiveMap={rackTextures[idx]}
              emissiveIntensity={1.25}
            />
          </mesh>
        </group>
      ))}

      {/* Hero & Flanking Trading Desks (positioned clear of low_angle_racks lens) */}
      <TradingDeskCluster
        position={[0, 0, 0]}
        monitorTex={monitorTex}
        isHero
      />
      <TradingDeskCluster position={[-4.4, 0, -2.4]} monitorTex={monitorTex} />
      <TradingDeskCluster position={[4.8, 0, -1.2]} monitorTex={monitorTex} />

      {/* Expressive Stylized 2.5D Trader Sprite positioned clearly right-of-monitors */}
      <mesh position={[0.48, 1.06 + traderBob, traderZ]}>
        <planeGeometry args={[1.1, 1.65]} />
        <meshLambertMaterial
          map={traderTex}
          alphaTest={0.5}
          side={THREE.DoubleSide}
          emissive="#ffffff"
          emissiveMap={traderTex}
          emissiveIntensity={0.55}
        />
      </mesh>
    </>
  );
};

export const TradingFloor3DWorld: React.FC<{
  shots: Shot[];
}> = ({ shots }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames, fps } = useVideoConfig();

  let cursor = 0;
  let activeShot = shots[0];
  let localFrame = frame;
  let beatDuration = 90;

  for (const s of shots) {
    const durFrames = Math.max(1, Math.ceil((s.actual_duration_sec || 3.2) * fps));
    if (frame < cursor + durFrames || s === shots[shots.length - 1]) {
      activeShot = s;
      localFrame = Math.max(0, frame - cursor);
      beatDuration = durFrames;
      break;
    }
    cursor += durFrames;
  }

  const totalProgress = Math.min(1, frame / Math.max(1, durationInFrames - 1));

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1220", overflow: "hidden" }}>
      <ThreeCanvas width={width} height={height} shadows>
        <SceneWorld
          shot={activeShot}
          frame={frame}
          localFrame={localFrame}
          beatDuration={beatDuration}
          totalProgress={totalProgress}
        />
      </ThreeCanvas>

      {activeShot?.hud_metric ? (
        <HudBadge label={activeShot.hud_metric} />
      ) : null}
    </AbsoluteFill>
  );
};
