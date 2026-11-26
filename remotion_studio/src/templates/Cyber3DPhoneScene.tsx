import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import type { Shot } from "../types";
import { HudBadge, NOIR_EASE } from "../utils/motion";

const CameraRig: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => {
  const { camera } = useThree();
  camera.position.set(x, y, z);
  camera.lookAt(0, 0, 0);
  return null;
};

const PhoneMeshRig: React.FC<{ frame: number; durationInFrames: number }> = ({
  frame,
  durationInFrames,
}) => {
  const safeDur = Math.max(2, durationInFrames);
  const progress = interpolate(frame, [0, safeDur - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const rotY = interpolate(progress, [0, 1], [-0.55, 0.35]) + Math.sin(frame / 28) * 0.08;
  const rotX = 0.14 + Math.cos(frame / 34) * 0.05;
  const rotZ = -0.08;
  const posY = Math.sin(frame / 22) * 0.08;

  const ringGeo = useMemo(() => new THREE.TorusGeometry(2.65, 0.014, 12, 96), []);

  return (
    <group>
      <group position={[-1.15, posY, 0]} rotation={[rotX, rotY, rotZ]}>
        {/* Outer metallic frame */}
        <mesh>
          <boxGeometry args={[1.76, 3.44, 0.14]} />
          <meshStandardMaterial color="#1E293B" metalness={0.92} roughness={0.22} />
        </mesh>

        {/* Inner dark body */}
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[1.66, 3.34, 0.14]} />
          <meshStandardMaterial color="#090D16" metalness={0.78} roughness={0.32} />
        </mesh>

        {/* Emissive OLED Screen */}
        <mesh position={[0, 0, 0.095]}>
          <planeGeometry args={[1.52, 3.12]} />
          <meshStandardMaterial
            color="#0B1324"
            emissive="#111D35"
            emissiveIntensity={1.15}
            roughness={0.2}
            metalness={0.1}
          />
        </mesh>

        {/* Crimson status header bar on screen */}
        <mesh position={[0, 1.32, 0.105]}>
          <planeGeometry args={[1.34, 0.14]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#EF4444"
            emissiveIntensity={1.6}
          />
        </mesh>

        {/* Screen encrypted data bars */}
        {[-0.4, -0.05, 0.3, 0.65].map((yPos, idx) => (
          <mesh key={idx} position={[idx % 2 === 0 ? -0.14 : 0.14, yPos, 0.105]}>
            <planeGeometry args={[0.92, 0.22]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#1E293B" : "#7F1D1D"}
              emissive={idx % 2 === 0 ? "#38BDF8" : "#EF4444"}
              emissiveIntensity={0.45}
            />
          </mesh>
        ))}

        {/* Camera lens array on back */}
        <mesh position={[-0.45, 1.25, -0.08]}>
          <cylinderGeometry args={[0.14, 0.14, 0.04, 24]} />
          <meshStandardMaterial color="#334155" metalness={0.95} roughness={0.15} />
        </mesh>
      </group>

      {/* Atmospheric orbital rings in deep space */}
      <mesh geometry={ringGeo} position={[-1.15, 0, -1.2]} rotation={[1.2, 0.2, frame * 0.006]}>
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.85}
          transparent
          opacity={0.35}
        />
      </mesh>
      <mesh geometry={ringGeo} position={[-1.15, 0, -1.5]} rotation={[0.8, -0.4, -frame * 0.005]}>
        <meshStandardMaterial
          color="#EF4444"
          emissive="#EF4444"
          emissiveIntensity={0.9}
          transparent
          opacity={0.28}
        />
      </mesh>
    </group>
  );
};

export const Cyber3DPhoneScene: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames, fps } = useVideoConfig();
  const safeDur = Math.max(2, durationInFrames);

  const progress = interpolate(frame, [0, safeDur - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: NOIR_EASE,
  });

  const camZ = interpolate(progress, [0, 1], [6.4, 5.1]);
  const camX = Math.sin(frame / 30) * 0.18;

  const messages =
    shot.chat_messages && shot.chat_messages.length > 0
      ? shot.chat_messages
      : [{ sender: "INTERCEPT_NODE", text: shot.subject_noun, incoming: true }];

  return (
    <AbsoluteFill style={{ backgroundColor: "#070A10", overflow: "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [camX, 0.1, camZ], fov: 40 }}
      >
        <color attach="background" args={["#070A10"]} />
        <fog attach="fog" args={["#070A10", 5.5, 15]} />
        <ambientLight intensity={0.5} />
        <pointLight position={[3.2, 2.8, 4.5]} intensity={32} color="#38BDF8" />
        <spotLight
          position={[-3.5, 4.0, 3.5]}
          angle={0.55}
          penumbra={0.8}
          intensity={38}
          color="#EF4444"
        />
        <pointLight position={[0, -2.5, 2.8]} intensity={16} color="#F59E0B" />
        <CameraRig x={camX} y={0.1} z={camZ} />
        <PhoneMeshRig frame={frame} durationInFrames={safeDur} />
      </ThreeCanvas>

      {/* Glowing encrypted chat message cards floating in 3D space */}
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "flex-end",
          paddingRight: 130,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: 720,
            display: "flex",
            flexDirection: "column",
            gap: 22,
            transform: "perspective(1100px) rotateY(-8deg) rotateX(2deg)",
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 16,
              letterSpacing: 2.5,
              color: "#38BDF8",
              borderBottom: "1px solid rgba(56, 189, 248, 0.35)",
              paddingBottom: 10,
            }}
          >
            DECRYPTED STREAM // REAL-TIME CAPTURE
          </div>

          {messages.map((msg, idx) => {
            const pop = spring({
              frame: frame - (idx * 16 + 4),
              fps,
              config: { damping: 14, stiffness: 170, mass: 0.8 },
            });
            const slideY = (1 - pop) * 28;
            return (
              <div
                key={`${idx}-${msg.sender}`}
                style={{
                  alignSelf: msg.incoming ? "flex-start" : "flex-end",
                  maxWidth: "86%",
                  opacity: pop,
                  transform: `translate3d(0, ${slideY.toFixed(2)}px, 0) scale(${(0.92 + 0.08 * pop).toFixed(4)})`,
                  padding: "18px 24px",
                  borderRadius: 12,
                  backgroundColor: msg.incoming
                    ? "rgba(15, 23, 42, 0.88)"
                    : "rgba(127, 29, 29, 0.62)",
                  border: msg.incoming
                    ? "1px solid rgba(56, 189, 248, 0.45)"
                    : "1px solid rgba(239, 68, 68, 0.72)",
                  boxShadow: msg.incoming
                    ? "0 16px 38px rgba(0, 0, 0, 0.7), 0 0 24px rgba(56, 189, 248, 0.18)"
                    : "0 16px 38px rgba(0, 0, 0, 0.7), 0 0 24px rgba(239, 68, 68, 0.25)",
                }}
              >
                <div
                  style={{
                    fontFamily: "monospace",
                    fontSize: 13,
                    letterSpacing: 1.8,
                    color: msg.incoming ? "#38BDF8" : "#FCA5A5",
                    marginBottom: 6,
                  }}
                >
                  {msg.sender}
                </div>
                <div
                  style={{
                    fontFamily: "sans-serif",
                    fontSize: 25,
                    fontWeight: 600,
                    lineHeight: 1.35,
                    color: "#F8FAFC",
                  }}
                >
                  {msg.text}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      <HudBadge label={shot.hud_badge || "INTERCEPT // ENCRYPTED"} />
    </AbsoluteFill>
  );
};
