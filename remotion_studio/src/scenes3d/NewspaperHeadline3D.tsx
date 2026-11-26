import React, { useMemo } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CameraMove, CharacterPose } from "../types";
import { CameraRig, type CameraRigTable } from "./CameraRig";
import { createWoodFloorTexture } from "./materials";
import {
  DeskLamp,
  GroundedWoodFloorAndTrim,
  LatheCoffeeMug,
  useDynamicCanvasTexture,
} from "./RoomShared";

interface SetProps {
  pose: CharacterPose;
  cameraMove: CameraMove;
}

const SLIDE_EASE = Easing.bezier(0.16, 1, 0.3, 1);

const CAMERA_RIGS: CameraRigTable = {
  dolly_out: {
    fromPos: [-0.15, 1.55, 0.65],
    toPos: [0.15, 1.95, 1.35],
    fromTarget: [-0.08, 0.82, 0.02],
    toTarget: [0.02, 0.82, 0.0],
    fov: 38,
  },
  lateral_truck: {
    fromPos: [-0.65, 1.72, 1.15],
    toPos: [0.65, 1.72, 1.15],
    fromTarget: [-0.25, 0.82, 0.0],
    toTarget: [0.25, 0.82, 0.0],
    fov: 39,
  },
  orbital_arc: {
    fromPos: [-0.55, 1.78, 1.12],
    toPos: [0.58, 1.65, 1.02],
    fromTarget: [0.0, 0.82, 0.0],
    toTarget: [0.0, 0.82, 0.0],
    fov: 38,
  },
  crane_drop: {
    fromPos: [0.25, 2.35, 1.45],
    toPos: [0.12, 1.52, 0.92],
    fromTarget: [0.0, 0.82, 0.0],
    toTarget: [0.0, 0.82, 0.0],
    fov: 38,
  },
  static_tripod: {
    fromPos: [0.08, 1.78, 1.18],
    toPos: [0.02, 1.76, 1.14],
    fromTarget: [0.0, 0.82, 0.0],
    toTarget: [0.0, 0.82, 0.0],
    fov: 38,
  },
};

function drawNewspaperFrontPage(
  ctx: CanvasRenderingContext2D,
  _frame: number,
  paper: "le_monde" | "ft"
): void {
  const W = 1024;
  const H = 1280;

  if (paper === "le_monde") {
    ctx.fillStyle = "#f2ede2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 76px Georgia, serif";
    ctx.fillText("Le Monde", 310, 122);
    ctx.font = "bold 22px monospace";
    ctx.fillText("PARIS  •  JANVIER 2008  •  ÉDITION SPÉCIALE", 215, 162);

    ctx.fillRect(54, 184, W - 108, 6);
    ctx.fillRect(54, 196, W - 108, 2);

    ctx.fillStyle = "#b91c1c";
    ctx.font = "bold 56px Georgia, serif";
    ctx.fillText("SOCIÉTÉ GÉNÉRALE:", 64, 274);
    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText("€4.9 BILLION ROGUE LOSS", 64, 342);

    ctx.font = "bold 26px sans-serif";
    ctx.fillStyle = "#44403c";
    ctx.fillText("TRADER JÉRÔME KERVIEL HID €49.9B IN UNAUTHORIZED FUTURES", 64, 396);

    // Chart/Photo Graphic Box
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(64, 434, 540, 340);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(92, 480);
    ctx.lineTo(220, 520);
    ctx.lineTo(350, 610);
    ctx.lineTo(570, 740);
    ctx.stroke();
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 36px monospace";
    ctx.fillText("-€4,900,000,000", 110, 545);

    // Columns
    ctx.fillStyle = "#292524";
    for (let row = 0; row < 12; row++) {
      ctx.fillRect(640, 444 + row * 28, 310, 12);
    }
    for (let col = 0; col < 3; col++) {
      const cx = 64 + col * 308;
      for (let row = 0; row < 14; row++) {
        ctx.fillRect(cx, 818 + row * 28, 278, 12);
      }
    }
  } else {
    // Financial Times iconic salmon newsprint
    ctx.fillStyle = "#f4d3b8";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#292524";
    ctx.lineWidth = 6;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    ctx.fillStyle = "#1c1917";
    ctx.font = "bold 68px Georgia, serif";
    ctx.fillText("FINANCIAL TIMES", 180, 120);
    ctx.font = "bold 22px monospace";
    ctx.fillText("LONDON • EUROPE • MARKETS SPECIAL REPORT", 210, 160);
    ctx.fillRect(54, 182, W - 108, 6);

    ctx.fillStyle = "#991b1b";
    ctx.font = "bold 54px Georgia, serif";
    ctx.fillText("PARIS BANK ROCKED", 64, 266);
    ctx.fillStyle = "#1c1917";
    ctx.fillText("BY RECORD $7.2B FRAUD", 64, 334);

    ctx.font = "bold 25px sans-serif";
    ctx.fillStyle = "#44403c";
    ctx.fillText("FORGED COUNTERPARTY EMAILS CONCEALED €49.9B EXPOSURE", 64, 388);

    ctx.fillStyle = "#1c1917";
    ctx.fillRect(64, 424, W - 128, 300);
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 46px monospace";
    ctx.fillText("EXPOSURE: €49,900,000,000", 110, 520);
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 52px monospace";
    ctx.fillText("SELL-OFF LOSS: $7.2B", 110, 610);

    ctx.fillStyle = "#44403c";
    for (let col = 0; col < 3; col++) {
      const cx = 64 + col * 308;
      for (let row = 0; row < 15; row++) {
        ctx.fillRect(cx, 770 + row * 28, 278, 12);
      }
    }
  }
}

export const NewspaperHeadline3D: React.FC<SetProps> = ({ cameraMove }) => {
  const frame = useCurrentFrame();
  const mahoganyTex = useMemo(
    () => createWoodFloorTexture("#61331d", "#3f1e10", 3, 2),
    []
  );
  const leMondeTex = useDynamicCanvasTexture(
    1024,
    1280,
    (ctx, f) => drawNewspaperFrontPage(ctx, f, "le_monde"),
    frame
  );
  const ftTex = useDynamicCanvasTexture(
    1024,
    1280,
    (ctx, f) => drawNewspaperFrontPage(ctx, f, "ft"),
    frame
  );

  // Subtle physical sliding entrance onto the desk
  const slide1 = interpolate(frame, [0, 22], [0.55, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SLIDE_EASE,
  });
  const slide2 = interpolate(frame, [8, 32], [-0.45, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: SLIDE_EASE,
  });

  const keyframe = CAMERA_RIGS[cameraMove];

  return (
    <>
      <color attach="background" args={["#120e0c"]} />
      <fogExp2 attach="fog" args={["#120e0c", 0.045]} />

      {/* Warm Investigative Desk Spotlight + Cool Studio Rim */}
      <ambientLight intensity={0.48} color="#fde68a" />
      <hemisphereLight args={["#fef3c7", "#291810", 0.65]} />
      <spotLight
        position={[-0.6, 2.8, 0.8]}
        angle={0.55}
        penumbra={0.5}
        intensity={8.5}
        color="#fde68a"
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <pointLight position={[-0.78, 1.35, -0.35]} intensity={3.2} color="#F59E0B" distance={4} />
      <pointLight position={[1.2, 2.0, -0.5]} intensity={1.8} color="#38BDF8" distance={6} />

      <CameraRig keyframe={keyframe} />

      <GroundedWoodFloorAndTrim
        baseHex="#4a2c1a"
        grainHex="#2f1a0e"
        wallTrimColor="#2b170d"
        backWallZ={-3.5}
      />

      {/* Dark Wood Wainscoting Backdrop */}
      <mesh position={[0, 2.0, -3.5]} receiveShadow>
        <planeGeometry args={[14, 4.5]} />
        <meshStandardMaterial color="#2a1911" roughness={0.78} />
      </mesh>

      {/* Rich Mahogany Investigative Desk */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.9, 0.09, 1.65]} />
          <meshStandardMaterial map={mahoganyTex} roughness={0.38} metalness={0.08} />
        </mesh>
        {[-1.25, 1.25].map((lx) => (
          <mesh key={lx} position={[lx, 0.37, 0]} castShadow>
            <boxGeometry args={[0.14, 0.74, 1.3]} />
            <meshStandardMaterial color="#3b1d10" roughness={0.5} />
          </mesh>
        ))}

        {/* Desk Props: Brass Lamp, Mug, Stacked Case Folders */}
        <DeskLamp position={[-1.08, 0.79, -0.45]} rotationY={0.45} />
        <LatheCoffeeMug position={[0.98, 0.79, -0.35]} color="#f59e0b" />
        {[0, 0.025].map((fy, i) => (
          <mesh
            key={fy}
            position={[0.96, 0.8 + fy, 0.25]}
            rotation={[0, i * 0.2 - 0.15, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.32, 0.022, 0.42]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.85} />
          </mesh>
        ))}

        {/* 3D Financial Times Front Page (Slightly underneath/right) */}
        <group
          position={[0.28 + slide2, 0.795, 0.06]}
          rotation={[0, -0.18, 0]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.012, 0.92]} />
            <meshStandardMaterial color="#f4d3b8" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[0.72, 0.9]} />
            <meshStandardMaterial map={ftTex} roughness={0.9} metalness={0.0} />
          </mesh>
        </group>

        {/* 3D Le Monde Front Page (Hero top/left overlapping) */}
        <group
          position={[-0.32 - slide1, 0.812, 0.08]}
          rotation={[0, 0.14, 0]}
        >
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.76, 0.014, 0.95]} />
            <meshStandardMaterial color="#f2ede2" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[0.74, 0.93]} />
            <meshStandardMaterial map={leMondeTex} roughness={0.9} metalness={0.0} />
          </mesh>
        </group>
      </group>
    </>
  );
};
