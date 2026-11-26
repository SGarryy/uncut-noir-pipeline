import React, { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { CameraKeyframe } from "../types";

const CAMERA_EASE = Easing.bezier(0.22, 1, 0.36, 1);

interface CameraRigProps {
  keyframe: CameraKeyframe;
  subtleHandheld?: boolean;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  keyframe,
  subtleHandheld = true,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { camera } = useThree();

  const safeDur = Math.max(2, durationInFrames);
  const t = interpolate(frame, [0, safeDur - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: CAMERA_EASE,
  });

  const px = interpolate(t, [0, 1], [keyframe.fromPos[0], keyframe.toPos[0]]);
  const py = interpolate(t, [0, 1], [keyframe.fromPos[1], keyframe.toPos[1]]);
  const pz = interpolate(t, [0, 1], [keyframe.fromPos[2], keyframe.toPos[2]]);

  const tx = interpolate(t, [0, 1], [keyframe.fromTarget[0], keyframe.toTarget[0]]);
  const ty = interpolate(t, [0, 1], [keyframe.fromTarget[1], keyframe.toTarget[1]]);
  const tz = interpolate(t, [0, 1], [keyframe.fromTarget[2], keyframe.toTarget[2]]);

  const floatX = subtleHandheld ? Math.sin(frame / 17) * 0.035 : 0;
  const floatY = subtleHandheld ? Math.cos(frame / 23) * 0.02 : 0;

  // Synchronous per-frame camera transform update for deterministic Remotion rendering
  camera.position.set(px + floatX, py + floatY, pz);
  camera.lookAt(tx, ty, tz);

  if (camera instanceof THREE.PerspectiveCamera && keyframe.fov) {
    if (Math.abs(camera.fov - keyframe.fov) > 0.05) {
      camera.fov = keyframe.fov;
      camera.updateProjectionMatrix();
    }
  }

  useEffect(() => {
    camera.position.set(px + floatX, py + floatY, pz);
    camera.lookAt(tx, ty, tz);
  }, [camera, px, py, pz, tx, ty, tz, floatX, floatY]);

  return null;
};
