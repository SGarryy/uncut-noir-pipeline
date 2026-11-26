import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { Character3D } from "./Character3D";
import { SKIN_TONES } from "./materials";
import {
  Beveled3DScreen,
  GroundedWoodFloorAndTrim,
  useDynamicCanvasTexture,
} from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [0.05, 1.48, 0.95],
    toPos: [0.65, 2.05, 2.55],
    fromTarget: [0.0, 0.92, -0.15],
    toTarget: [0.0, 1.1, -0.4],
    fov: 42,
  },
  lateral_truck: {
    fromPos: [-1.8, 1.88, 2.35],
    toPos: [1.8, 1.88, 2.35],
    fromTarget: [-0.2, 1.05, -0.3],
    toTarget: [0.2, 1.05, -0.3],
    fov: 43,
  },
  orbital_arc: {
    fromPos: [-2.15, 2.15, 2.15],
    toPos: [2.05, 1.85, 2.25],
    fromTarget: [0.0, 1.02, -0.25],
    toTarget: [0.0, 1.1, -0.35],
    fov: 44,
  },
  crane_drop: {
    fromPos: [0.35, 3.05, 2.85],
    toPos: [0.15, 1.75, 2.05],
    fromTarget: [0.0, 1.0, -0.3],
    toTarget: [0.0, 1.15, -0.45],
    fov: 44,
  },
  static_tripod: {
    fromPos: [0.25, 1.92, 2.35],
    toPos: [0.18, 1.9, 2.3],
    fromTarget: [0.0, 1.08, -0.3],
    toTarget: [0.0, 1.08, -0.3],
    fov: 43,
  },
};

function drawTelemetryBoard(ctx: CanvasRenderingContext2D, frame: number): void {
  const W = 1024;
  const H = 512;
  ctx.fillStyle = "#08101c";
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  ctx.fillStyle = "#111b2e";
  ctx.fillRect(0, 0, W, 68);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(0, 66, W, 3);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 26px monospace";
  ctx.fillText("EUROPEAN FUTURES EXPOSURE TELEMETRY", 32, 43);

  const climbProgress = Math.min(1, frame / 65);
  const currentB = (12.4 + climbProgress * 37.5).toFixed(1);
  const formatted =
    climbProgress >= 0.99 ? "€49,900,000,000" : `€${currentB} BILLION`;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 22px monospace";
  ctx.fillText("AGGREGATE HIDDEN CONTRACTS (PARIS -> EUREX / LIFFE):", 36, 128);

  ctx.fillStyle = climbProgress >= 0.9 ? "#ef4444" : "#f59e0b";
  ctx.font = "bold 66px monospace";
  ctx.fillText(formatted, 34, 210);

  const bars = [
    ["EURO STOXX 50 (FRANKFURT)", 0.92, "#ef4444"],
    ["DAX 30 FUTURES (EUREX)", 0.68, "#f59e0b"],
    ["FTSE 100 (LONDON)", 0.44, "#38bdf8"],
  ] as const;

  bars.forEach(([label, pct, col], idx) => {
    const y = 278 + idx * 72;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 20px monospace";
    ctx.fillText(label, 36, y);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(36, y + 12, 920, 26);
    ctx.fillStyle = col;
    ctx.fillRect(36, y + 12, 920 * pct * (0.35 + 0.65 * climbProgress), 26);
  });
}

function drawCityTag(label: string, sub: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(9, 13, 22, 0.92)";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = accent;
  ctx.fillRect(4, 4, 18, 152);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px monospace";
  ctx.fillText(label, 38, 68);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 26px monospace";
  ctx.fillText(sub, 38, 118);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const EuropeNetworkMap3D: React.FC<SetProps> = ({ cameraMove }) => {
  const frame = useCurrentFrame();
  const telemetryTex = useDynamicCanvasTexture(1024, 512, drawTelemetryBoard, frame);

  // Extruded Western Europe landmass geometry
  const europeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    // Iberia -> France -> Benelux -> Germany -> Denmark -> Alps -> Italy north -> Pyrenees
    shape.moveTo(-1.35, -0.75);
    shape.lineTo(-1.42, -0.22);
    shape.lineTo(-0.88, -0.15);
    shape.lineTo(-0.78, 0.18);
    shape.lineTo(-0.42, 0.36);
    shape.lineTo(-0.08, 0.56);
    shape.lineTo(0.32, 0.72);
    shape.lineTo(0.82, 0.66);
    shape.lineTo(1.05, 0.22);
    shape.lineTo(0.92, -0.25);
    shape.lineTo(0.45, -0.45);
    shape.lineTo(0.55, -0.82);
    shape.lineTo(0.28, -0.85);
    shape.lineTo(0.08, -0.42);
    shape.lineTo(-0.42, -0.46);
    shape.lineTo(-0.76, -0.78);
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
  }, []);

  // UK / Britain island extruded
  const ukGeo = useMemo(() => {
    const uk = new THREE.Shape();
    uk.moveTo(-1.12, 0.35);
    uk.lineTo(-1.18, 0.72);
    uk.lineTo(-0.92, 0.96);
    uk.lineTo(-0.74, 0.78);
    uk.lineTo(-0.72, 0.42);
    uk.closePath();
    return new THREE.ExtrudeGeometry(uk, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
  }, []);

  // 3D Crimson/Gold Transaction Tube Arcs from Paris -> Frankfurt & Paris -> London
  const paris = useMemo(() => new THREE.Vector3(-0.36, 0.94, 0.08), []);
  const frankfurt = useMemo(() => new THREE.Vector3(0.48, 0.94, -0.24), []);
  const london = useMemo(() => new THREE.Vector3(-0.82, 0.94, -0.52), []);

  const curveFrankfurt = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        paris,
        new THREE.Vector3(0.06, 1.48, -0.08),
        frankfurt,
      ]),
    [paris, frankfurt]
  );
  const curveLondon = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        paris,
        new THREE.Vector3(-0.59, 1.42, -0.22),
        london,
      ]),
    [paris, london]
  );

  const tubeFrankfurtGeo = useMemo(
    () => new THREE.TubeGeometry(curveFrankfurt, 32, 0.022, 10, false),
    [curveFrankfurt]
  );
  const tubeLondonGeo = useMemo(
    () => new THREE.TubeGeometry(curveLondon, 32, 0.022, 10, false),
    [curveLondon]
  );

  const pulseT = (frame % 45) / 45;
  const pulsePosF = useMemo(() => curveFrankfurt.getPointAt(pulseT), [curveFrankfurt, pulseT]);
  const pulsePosL = useMemo(() => curveLondon.getPointAt((pulseT + 0.5) % 1), [curveLondon, pulseT]);

  const parisTag = useMemo(() => drawCityTag("PARIS", "SOCGEN DESK", "#ef4444"), []);
  const frankfurtTag = useMemo(() => drawCityTag("FRANKFURT", "EUREX €43B", "#f59e0b"), []);
  const londonTag = useMemo(() => drawCityTag("LONDON", "LIFFE €6.6B", "#38bdf8"), []);

  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#0a121f"]} />
      <fogExp2 attach="fog" args={["#0a121f", 0.028]} />

      <ambientLight intensity={0.55} color="#cbd5e1" />
      <hemisphereLight args={["#38bdf8", "#1e293b", 0.8]} />
      <directionalLight
        position={[4, 7.5, 4.5]}
        intensity={1.4}
        color="#e0f2fe"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[0, 2.2, 0]} intensity={2.8} color="#f59e0b" distance={6.5} />
      <pointLight position={[-0.4, 1.3, 0.1]} intensity={2.2} color="#ef4444" distance={4} />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#263344"
        grainHex="#1a2433"
        wallTrimColor="#0f172a"
        backWallZ={-3.8}
        aoCenters={[
          [0, 0, 2.1, 1.3],
          [-2.05, -0.5, 0.45, 0.45],
          [2.05, -0.5, 0.45, 0.45],
        ]}
      />

      {/* War-Room Rear Wall */}
      <mesh position={[0, 2.4, -3.8]} receiveShadow>
        <planeGeometry args={[16, 5.2]} />
        <meshStandardMaterial color="#131e30" roughness={0.85} />
      </mesh>

      {/* War-Room Map Table */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 0.12, 2.25]} />
          <meshStandardMaterial color="#1e293b" metalness={0.35} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.845, 0]} receiveShadow>
          <boxGeometry args={[3.25, 0.02, 2.0]} />
          <meshStandardMaterial color="#0b1526" roughness={0.6} />
        </mesh>
        {[-1.4, 1.4].map((lx) => (
          <mesh key={lx} position={[lx, 0.39, 0]} castShadow>
            <boxGeometry args={[0.24, 0.78, 1.4]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        ))}

        {/* 3D Extruded Western Europe + UK Topographic Meshes */}
        <mesh
          geometry={europeGeo}
          position={[0.05, 0.855, 0.05]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.18} />
        </mesh>
        <mesh
          geometry={ukGeo}
          position={[0.05, 0.855, 0.05]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.18} />
        </mesh>

        {/* Glowing City Beacons + Compact 3D Label Plaques (kept clear of telemetry screen) */}
        {[
          { pos: paris, color: "#ef4444", tag: parisTag, dy: 0.22 },
          { pos: frankfurt, color: "#f59e0b", tag: frankfurtTag, dy: 0.24 },
          { pos: london, color: "#38bdf8", tag: londonTag, dy: 0.22 },
        ].map((city, idx) => (
          <group key={idx} position={[city.pos.x, city.pos.y, city.pos.z]}>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.04, 16]} />
              <meshBasicMaterial color={city.color} />
            </mesh>
            <mesh position={[0, city.dy / 2, 0]}>
              <cylinderGeometry args={[0.01, 0.01, city.dy, 8]} />
              <meshBasicMaterial color={city.color} />
            </mesh>
            <mesh position={[0, city.dy + 0.07, 0]}>
              <planeGeometry args={[0.56, 0.18]} />
              <meshBasicMaterial map={city.tag} />
            </mesh>
          </group>
        ))}

        {/* 3D Curved Transaction Tubes + Animated Packet Spheres */}
        <mesh geometry={tubeFrankfurtGeo} castShadow>
          <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.85} />
        </mesh>
        <mesh geometry={tubeLondonGeo} castShadow>
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[pulsePosF.x, pulsePosF.y, pulsePosF.z]}>
          <sphereGeometry args={[0.045, 14, 12]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
        <mesh position={[pulsePosL.x, pulsePosL.y, pulsePosL.z]}>
          <sphereGeometry args={[0.045, 14, 12]} />
          <meshBasicMaterial color="#fca5a5" />
        </mesh>

        {/* Elevated Beveled 3D Telemetry Screen on Rear Edge of Table */}
        <Beveled3DScreen
          texture={telemetryTex}
          width={1.68}
          height={0.84}
          position={[0, 1.66, -0.98]}
          withStand
        />
      </group>

      {/* Two War-Room Analysts Flanking Map Table */}
      <Character3D
        pose="pointing"
        phaseOffset={0.2}
        position={[-2.05, 0, -0.4]}
        rotationY={0.78}
        seated={false}
        skinColor={SKIN_TONES.warm}
        suitColor="#1e293b"
        tieColor="#ef4444"
        hairColor="#2b1d19"
        hairStyle="parted"
      />
      <Character3D
        pose="gesturing"
        phaseOffset={1.1}
        position={[2.05, 0, -0.4]}
        rotationY={-0.78}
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
