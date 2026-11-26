import React, { useMemo } from "react";
import * as THREE from "three";
import { createNightBuildingWindowTex, createWoodFloorTexture } from "./materials";

export function useDynamicCanvasTexture(
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D, frame: number) => void,
  frame: number
): THREE.CanvasTexture {
  const bundle = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { canvas, ctx, tex };
  }, [width, height]);

  drawFn(bundle.ctx, frame);
  bundle.tex.needsUpdate = true;
  return bundle.tex;
}

export const Beveled3DScreen: React.FC<{
  texture: THREE.Texture;
  width: number;
  height: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  withStand?: boolean;
  emissiveIntensity?: number;
}> = ({
  texture,
  width,
  height,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  withStand = false,
  emissiveIntensity = 0.92,
}) => (
  <group position={position} rotation={rotation}>
    {withStand && (
      <>
        <mesh position={[0, -height * 0.56, -0.04]} castShadow>
          <cylinderGeometry args={[0.03, 0.042, height * 0.45, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.32} />
        </mesh>
        <mesh position={[0, -height * 0.78, 0]} castShadow receiveShadow>
          <boxGeometry args={[width * 0.34, 0.022, 0.2]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
        </mesh>
      </>
    )}
    <mesh castShadow receiveShadow>
      <boxGeometry args={[width + 0.06, height + 0.05, 0.05]} />
      <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.34} />
    </mesh>
    <mesh position={[0, 0, 0.028]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial
        map={texture}
        emissive="#ffffff"
        emissiveMap={texture}
        emissiveIntensity={emissiveIntensity}
        roughness={0.94}
        metalness={0.0}
      />
    </mesh>
  </group>
);

export const GroundedWoodFloorAndTrim: React.FC<{
  baseHex?: string;
  grainHex?: string;
  wallTrimColor?: string;
  backWallZ?: number;
  aoCenters?: Array<[number, number, number, number]>;
}> = ({
  baseHex = "#8c6642",
  grainHex = "#634326",
  wallTrimColor = "#1e293b",
  backWallZ = -4.95,
  aoCenters = [],
}) => {
  const floorTex = useMemo(
    () => createWoodFloorTexture(baseHex, grainHex, 7, 7),
    [baseHex, grainHex]
  );

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial map={floorTex} roughness={0.72} metalness={0.04} />
      </mesh>
      {/* Back baseboard trim */}
      <mesh position={[0, 0.075, backWallZ + 0.14]} receiveShadow>
        <boxGeometry args={[22, 0.15, 0.08]} />
        <meshStandardMaterial color={wallTrimColor} roughness={0.55} />
      </mesh>
      {/* Soft AO grounding disks beneath desks/chairs */}
      {aoCenters.map(([x, z, rx, rz], idx) => (
        <mesh
          key={idx}
          position={[x, 0.004, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[rx, rz, 1]}
        >
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color="#090d16" transparent opacity={0.28} />
        </mesh>
      ))}
    </>
  );
};

export const ErgonomicChair: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.04, 0.32, 0.08, 5]} />
      <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.035, 0.04, 0.4, 12]} />
      <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.56, 0.08, 0.54]} />
      <meshStandardMaterial color="#1e293b" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.88, -0.24]} rotation={[-0.08, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.52, 0.72, 0.08]} />
      <meshStandardMaterial color="#0f172a" roughness={0.85} />
    </mesh>
    {[-0.29, 0.29].map((ax) => (
      <group key={ax} position={[ax, 0.64, 0.02]}>
        <mesh position={[0, -0.07, 0]} castShadow>
          <boxGeometry args={[0.04, 0.16, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]} castShadow>
          <boxGeometry args={[0.07, 0.035, 0.28]} />
          <meshStandardMaterial color="#0f172a" roughness={0.75} />
        </mesh>
      </group>
    ))}
  </group>
);

export const DeskLamp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.095, 0.115, 0.045, 16]} />
      <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0.04, 0.25, 0]} rotation={[0, 0, -0.22]} castShadow>
      <cylinderGeometry args={[0.016, 0.016, 0.46, 10]} />
      <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0.15, 0.46, 0.03]} rotation={[0.25, 0, -0.58]} castShadow>
      <coneGeometry args={[0.12, 0.16, 18]} />
      <meshStandardMaterial color="#d97706" roughness={0.42} metalness={0.25} />
    </mesh>
    <mesh position={[0.19, 0.41, 0.04]}>
      <sphereGeometry args={[0.038, 12, 10]} />
      <meshBasicMaterial color="#fde68a" />
    </mesh>
  </group>
);

export const PottedPlant: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.24, 0.18, 0.56, 16]} />
      <meshStandardMaterial color="#b45309" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.21, 0.21, 0.04, 16]} />
      <meshStandardMaterial color="#3f2718" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.72, 0]} castShadow>
      <cylinderGeometry args={[0.03, 0.04, 0.42, 8]} />
      <meshStandardMaterial color="#5c3d28" roughness={0.85} />
    </mesh>
    {[
      [0, 1.05, 0, 0.34],
      [-0.18, 0.92, 0.12, 0.24],
      [0.18, 0.95, -0.1, 0.25],
      [0.05, 1.24, 0.05, 0.22],
    ].map(([lx, ly, lz, r], idx) => (
      <mesh key={idx} position={[lx, ly, lz]} castShadow receiveShadow>
        <dodecahedronGeometry args={[r, 1]} />
        <meshStandardMaterial color={idx % 2 === 0 ? "#15803d" : "#166534"} roughness={0.82} />
      </mesh>
    ))}
  </group>
);

export const LatheCoffeeMug: React.FC<{
  position: [number, number, number];
  color?: string;
}> = ({ position, color = "#e2e8f0" }) => {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.044, 0.0),
      new THREE.Vector2(0.046, 0.1),
      new THREE.Vector2(0.039, 0.1),
      new THREE.Vector2(0.038, 0.015),
      new THREE.Vector2(0.0, 0.015),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }, []);

  return (
    <group position={position}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0.046, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.024, 0.007, 8, 14, Math.PI]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.037, 14]} />
        <meshStandardMaterial color="#3b1f0e" roughness={0.2} />
      </mesh>
    </group>
  );
};

export const NightSkyline3D: React.FC = () => {
  const buildingTextures = useMemo(
    () => [1, 2, 3, 4].map((s) => createNightBuildingWindowTex(s)),
    []
  );
  const buildings = useMemo(
    () => [
      { x: -7.8, z: -9.5, w: 2.2, h: 10.5, d: 2.2, t: 0 },
      { x: -5.0, z: -11.2, w: 2.6, h: 13.5, d: 2.6, t: 1 },
      { x: -2.2, z: -9.8, w: 2.0, h: 9.2, d: 2.0, t: 2 },
      { x: 0.4, z: -12.0, w: 2.8, h: 15.0, d: 2.6, t: 3 },
      { x: 3.4, z: -10.4, w: 2.3, h: 11.4, d: 2.2, t: 0 },
      { x: -9.5, z: -5.5, w: 2.4, h: 11.0, d: 2.4, t: 2 },
      { x: -9.8, z: -1.5, w: 2.2, h: 9.5, d: 2.2, t: 1 },
    ],
    []
  );

  return (
    <>
      {buildings.map((b, idx) => (
        <mesh key={idx} position={[b.x, b.h / 2 - 2.0, b.z]}>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial
            map={buildingTextures[b.t]}
            emissive="#ffffff"
            emissiveMap={buildingTextures[b.t]}
            emissiveIntensity={0.68}
            roughness={0.6}
          />
        </mesh>
      ))}
    </>
  );
};
