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
import type { Shot } from "../types";
import { HudBadge, NOIR_EASE } from "../utils/motion";

function formatAnimatedMetric(rawValue: string, progress: number): string {
  const match = rawValue.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
  if (!match) {
    return rawValue;
  }
  const [, prefix, numPart, suffix] = match;
  const hasCommas = numPart.includes(",");
  const decimals = numPart.includes(".") ? numPart.split(".")[1].length : 0;
  const target = parseFloat(numPart.replace(/,/g, ""));
  if (Number.isNaN(target)) {
    return rawValue;
  }
  const formatted = (target * progress).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: hasCommas,
  });
  return `${prefix}${formatted}${suffix}`;
}

function latLonToVec3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const NODE_COORDS: Array<[number, number]> = [
  [32.7, -117.1], // San Diego
  [-33.8, 151.2], // Sydney
  [52.3, 4.9], // Amsterdam
  [4.7, -74.0], // Bogota
  [38.9, -77.0], // Washington DC
];

const CameraRig: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => {
  const { camera } = useThree();
  camera.position.set(x, y, z);
  camera.lookAt(0, 0, 0);
  return null;
};

const GlobeRig: React.FC<{ frame: number; durationInFrames: number }> = ({
  frame,
  durationInFrames,
}) => {
  const safeDur = Math.max(2, durationInFrames);
  const progress = interpolate(frame, [0, safeDur - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const globeRotY = interpolate(progress, [0, 1], [-0.4, 0.65]);
  const beaconPulse = 1 + ((Math.sin(frame / 6) + 1) * 0.5) * 0.45;

  const { nodes, arcs } = useMemo(() => {
    const r = 1.82;
    const pts = NODE_COORDS.map(([lat, lon]) => latLonToVec3(lat, lon, r));
    const pairs: Array<[number, number]> = [
      [0, 1],
      [0, 4],
      [4, 2],
      [3, 4],
      [2, 1],
    ];
    const tubeGeos = pairs.map(([aIdx, bIdx]) => {
      const a = pts[aIdx];
      const b = pts[bIdx];
      const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(2.65);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      return new THREE.TubeGeometry(curve, 44, 0.018, 8, false);
    });
    return { nodes: pts, arcs: tubeGeos };
  }, []);

  return (
    <group position={[-0.75, -0.1, 0]} rotation={[0.25, globeRotY, 0.08]}>
      {/* Dark solid globe core */}
      <mesh>
        <sphereGeometry args={[1.78, 48, 48]} />
        <meshStandardMaterial color="#0D1422" metalness={0.55} roughness={0.6} />
      </mesh>

      {/* Wireframe latitude/longitude lattice */}
      <mesh>
        <sphereGeometry args={[1.8, 32, 22]} />
        <meshStandardMaterial
          color="#334155"
          emissive="#1E293B"
          emissiveIntensity={0.65}
          wireframe
        />
      </mesh>

      {/* Glowing crimson node beacons */}
      {nodes.map((pos, idx) => (
        <group key={idx} position={[pos.x, pos.y, pos.z]}>
          <mesh scale={beaconPulse}>
            <sphereGeometry args={[0.055, 16, 16]} />
            <meshStandardMaterial
              color="#EF4444"
              emissive="#EF4444"
              emissiveIntensity={2.6}
            />
          </mesh>
        </group>
      ))}

      {/* 3D Trajectory Arcs */}
      {arcs.map((geo, idx) => (
        <mesh key={idx} geometry={geo}>
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={1.6}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  );
};

export const Network3DGlobeScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const safeDur = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDur - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const countProgress = interpolate(
    frame,
    [4, Math.round(safeDur * 0.72)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: NOIR_EASE,
    }
  );

  const camZ = interpolate(progress, [0, 1], [5.8, 4.7]);

  const ledger = shot.ledger_data ?? {
    from_label: "GLOBAL NODES",
    to_label: "FEDERAL SERVER",
    metric_label: shot.subject_noun.toUpperCase(),
    metric_value: "100%",
  };

  const displayMetric = formatAnimatedMetric(ledger.metric_value, countProgress);

  return (
    <AbsoluteFill style={{ backgroundColor: "#060911", overflow: "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 0.35, camZ], fov: 42 }}
      >
        <color attach="background" args={["#060911"]} />
        <fog attach="fog" args={["#060911", 5, 14]} />
        <ambientLight intensity={0.45} />
        <pointLight position={[4, 3, 5]} intensity={35} color="#60A5FA" />
        <pointLight position={[-4, -2, 3]} intensity={28} color="#EF4444" />
        <CameraRig x={0} y={0.35} z={camZ} />
        <GlobeRig frame={frame} durationInFrames={safeDur} />
      </ThreeCanvas>

      {/* Cold-Ledger Telemetry HUD Overlay */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "flex-end",
          paddingRight: 110,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 580,
            padding: "36px 40px",
            backgroundColor: "rgba(11, 14, 20, 0.84)",
            border: "1px solid rgba(239, 68, 68, 0.45)",
            borderLeft: "5px solid #EF4444",
            borderRadius: 8,
            boxShadow: "0 24px 60px rgba(0, 0, 0, 0.78)",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 16,
              letterSpacing: 2.4,
              color: "#94A3B8",
            }}
          >
            {ledger.metric_label}
          </div>

          <div
            style={{
              fontFamily: "monospace",
              fontSize: 66,
              fontWeight: 800,
              color: "#EF4444",
              textShadow: "0 0 26px rgba(239, 68, 68, 0.45)",
              lineHeight: 1.05,
            }}
          >
            {displayMetric}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 14,
              borderTop: "1px solid rgba(148, 163, 184, 0.22)",
              fontFamily: "monospace",
              fontSize: 16,
              color: "#F8FAFC",
            }}
          >
            <span style={{ color: "#F59E0B" }}>{ledger.from_label}</span>
            <span style={{ color: "#EF4444" }}>━━━▶</span>
            <span>{ledger.to_label}</span>
          </div>
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || "TELEMETRY // GLOBAL"} />
    </AbsoluteFill>
  );
};
