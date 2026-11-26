import * as THREE from "three";
import type { FaceExpression } from "../types";

export const INK_HEX = "#2a1612";

let _cachedToonRamp: THREE.DataTexture | null = null;
export function getToonRampTexture(): THREE.DataTexture {
  if (_cachedToonRamp) {
    return _cachedToonRamp;
  }
  const data = new Uint8Array([
    158, 158, 158, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _cachedToonRamp = tex;
  return tex;
}

export function createInkMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: INK_HEX,
    side: THREE.BackSide,
  });
}

export function createWoodFloorTexture(
  baseHex = "#d8b48a",
  grainHex = "#b88e60",
  repeatX = 6,
  repeatY = 6
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    const toneOffset = ((row * 37) % 16) - 8;
    ctx.fillStyle =
      toneOffset > 0 ? "rgba(255,245,230,0.08)" : "rgba(90,50,20,0.06)";
    ctx.fillRect(0, y, 512, plankH);

    // Subtle wood grain streaks
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2;
    for (let g = 0; g < 5; g++) {
      const gy = y + 10 + g * 11;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((row + g) % 3) - 1, 340, gy - 1, 512, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Plank seam
    ctx.fillStyle = "rgba(65, 38, 18, 0.32)";
    ctx.fillRect(0, y, 512, 2);

    // Staggered vertical plank joint
    const jointX = ((row * 192 + 96) % 480) + 16;
    ctx.fillRect(jointX, y, 2, plankH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMarbleGridTexture(
  bgHex = "#e2e8f0",
  lineHex = "#cbd5e1",
  repeat = 6
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFaceDecalTexture(
  expression: FaceExpression,
  blink = false
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);

  const leftEyeX = 190;
  const rightEyeX = 322;
  const eyeY = 236;

  // Eyebrows
  ctx.strokeStyle = INK_HEX;
  ctx.lineCap = "round";
  ctx.lineWidth = 14;

  if (expression === "panicked" || expression === "shocked") {
    // High worried inner-arched brows
    ctx.beginPath();
    ctx.moveTo(150, 198);
    ctx.quadraticCurveTo(188, 174, 224, 188);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(288, 188);
    ctx.quadraticCurveTo(324, 174, 362, 198);
    ctx.stroke();
  } else if (expression === "focused" || expression === "serious") {
    // Slightly furrowed flat brows
    ctx.beginPath();
    ctx.moveTo(154, 192);
    ctx.lineTo(222, 206);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(290, 206);
    ctx.lineTo(358, 192);
    ctx.stroke();
  } else {
    // Deadpan flat brows
    ctx.beginPath();
    ctx.moveTo(156, 196);
    ctx.lineTo(220, 196);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(292, 196);
    ctx.lineTo(356, 196);
    ctx.stroke();
  }

  // Eyes (signature thuann-vn heavy-lid dark oval eyes)
  if (blink) {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 24, eyeY);
    ctx.lineTo(leftEyeX + 24, eyeY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rightEyeX - 24, eyeY);
    ctx.lineTo(rightEyeX + 24, eyeY);
    ctx.stroke();
  } else if (expression === "shocked" || expression === "panicked") {
    // Wide white sclera + pinpoint dark pupils
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 27, 31, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK_HEX;
      ctx.stroke();

      ctx.fillStyle = INK_HEX;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 3, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = INK_HEX;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 2, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 5, eyeY - 5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mouth (minimal clean cartoon line/oval, no nose/cheeks)
  ctx.strokeStyle = INK_HEX;
  ctx.lineWidth = 12;
  ctx.lineCap = "round";

  if (expression === "panicked") {
    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.ellipse(256, 336, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.stroke();
  } else if (expression === "shocked") {
    ctx.fillStyle = "#7f1d1d";
    ctx.beginPath();
    ctx.ellipse(256, 332, 20, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();
  } else if (expression === "serious") {
    ctx.beginPath();
    ctx.moveTo(222, 332);
    ctx.quadraticCurveTo(256, 318, 290, 332);
    ctx.stroke();
  } else {
    // Calm deadpan / focused slight line
    ctx.beginPath();
    ctx.moveTo(228, 328);
    ctx.quadraticCurveTo(256, 336, 284, 326);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTradingScreenTexture(
  mode: "green_charts" | "fake_override" | "crash_wall" | "margin_call",
  tick = 0
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = mode === "green_charts" ? "#0f172a" : "#111827";
  ctx.fillRect(0, 0, 512, 320);

  // Grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y <= 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  if (mode === "green_charts") {
    ctx.fillStyle = "#22c55e";
    ctx.font = "bold 20px monospace";
    ctx.fillText("CAC-40 FUTURES  +2.84%", 28, 40);

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 240);
    for (let i = 0; i <= 14; i++) {
      const px = 24 + i * 33;
      const py = 230 - i * 9 + Math.sin(i * 1.4 + tick * 0.4) * 18;
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = "rgba(34, 197, 94, 0.18)";
    ctx.fillRect(28, 254, 456, 36);
    ctx.fillStyle = "#86efac";
    ctx.font = "bold 16px monospace";
    ctx.fillText("LIMIT: $50M   STATUS: ACTIVE", 42, 278);
  } else if (mode === "fake_override") {
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 464, 272);
    ctx.fillStyle = "rgba(245, 158, 11, 0.18)";
    ctx.fillRect(24, 24, 464, 54);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 22px monospace";
    ctx.fillText("ADMIN OVERRIDE // BACKOFFICE", 44, 58);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "19px monospace";
    ctx.fillText("USER: KERVIEL_SUPERVISOR", 44, 122);
    ctx.fillText("PASS: ******************", 44, 158);
    ctx.fillText("HEDGE ORDER: -$4.9B [FAKE]", 44, 194);

    ctx.fillStyle = tick % 2 === 0 ? "#ef4444" : "#f59e0b";
    ctx.fillRect(44, 224, 300, 44);
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 21px monospace";
    ctx.fillText("BYPASS GRANTED", 94, 253);
  } else if (mode === "crash_wall") {
    ctx.fillStyle = "#18090c";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 24px monospace";
    ctx.fillText("GLOBAL LIQUIDATION // LIVE", 28, 42);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 54px monospace";
    ctx.fillText("-$7.2B", 28, 112);

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(28, 138);
    for (let i = 0; i <= 14; i++) {
      const px = 28 + i * 32;
      const py = 138 + i * 10.5 + Math.cos(i * 1.7 + tick * 0.5) * 12;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = "#1a0b0e";
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 20, 472, 280);
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("EMERGENCY BOARD BRIEFING", 46, 76);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 52px monospace";
    ctx.fillText("EXPOSURE: $73B", 46, 164);
    ctx.fillStyle = "#fca5a5";
    ctx.font = "bold 24px monospace";
    ctx.fillText("MARGIN CALL IMMINENT", 46, 228);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCitySkylineTexture(
  skyTop = "#60a5fa",
  skyBottom = "#dbeafe",
  buildingHex = "#64748b",
  windowHex = "#f8fafc"
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft clouds
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(50 + i * 90, 44 + (i % 2) * 18, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // City silhouettes + crisp glass windows
  const heights = [120, 165, 95, 195, 140, 175, 110, 185, 130, 155];
  for (let i = 0; i < heights.length; i++) {
    const bw = 48;
    const bx = i * 51 + 2;
    const bh = heights[i];
    const by = 256 - bh;
    ctx.fillStyle = buildingHex;
    ctx.fillRect(bx, by, bw, bh);

    ctx.fillStyle = windowHex;
    ctx.globalAlpha = 0.65;
    for (let wy = by + 10; wy < 246; wy += 16) {
      for (let wx = bx + 8; wx < bx + bw - 10; wx += 12) {
        ctx.fillRect(wx, wy, 7, 9);
      }
    }
    ctx.globalAlpha = 1.0;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
