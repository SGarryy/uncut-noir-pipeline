import * as THREE from "three";
import type { FaceExpression } from "../types";

export const INK_HEX = "#2a1612";

export const SKIN_TONES = {
  fair: "#F1C27D",
  warm: "#E0AC69",
  tan: "#C68642",
  deep: "#8D5524",
} as const;

export function createHairStrandTexture(baseHex = "#2b1d19"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 6) {
    ctx.strokeStyle =
      x % 12 === 0 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 3, 85, x - 3, 170, x, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodFloorTexture(
  baseHex = "#9c744e",
  grainHex = "#735032",
  repeatX = 7,
  repeatY = 7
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
      toneOffset > 0 ? "rgba(255,245,230,0.07)" : "rgba(45,24,10,0.07)";
    ctx.fillRect(0, y, 512, plankH);

    // Wood grain streaks
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      const gy = y + 9 + g * 9.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((row + g) % 3) - 1, 340, gy - 1, 512, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Distinct dark plank groove line
    ctx.fillStyle = "rgba(38, 20, 8, 0.45)";
    ctx.fillRect(0, y, 512, 3);

    // Staggered vertical plank end joint
    const jointX = ((row * 192 + 96) % 480) + 16;
    ctx.fillRect(jointX, y, 3, plankH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createMarbleGridTexture(
  bgHex = "#1e293b",
  lineHex = "#334155",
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

  const leftEyeX = 188;
  const rightEyeX = 324;
  const eyeY = 238;

  // Eyebrows
  ctx.strokeStyle = INK_HEX;
  ctx.lineCap = "round";
  ctx.lineWidth = 14;

  if (expression === "panicked" || expression === "shocked") {
    // Raised inner-angled brows (/ \) conveying distress & alarm—never happy
    ctx.beginPath();
    ctx.moveTo(148, 198);
    ctx.lineTo(222, 168);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(290, 168);
    ctx.lineTo(364, 198);
    ctx.stroke();
  } else if (expression === "focused" || expression === "serious") {
    // Furrowed downward inner brows (\ /)
    ctx.beginPath();
    ctx.moveTo(152, 188);
    ctx.lineTo(222, 206);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(290, 206);
    ctx.lineTo(360, 188);
    ctx.stroke();
  } else {
    // Calm straight deadpan brows
    ctx.beginPath();
    ctx.moveTo(156, 196);
    ctx.lineTo(220, 196);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(292, 196);
    ctx.lineTo(356, 196);
    ctx.stroke();
  }

  // Eyes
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
    // Wide alert sclera + small tense pupils + upper crease
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 28, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = INK_HEX;
      ctx.stroke();

      ctx.fillStyle = INK_HEX;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 3, eyeY - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 2, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK_HEX;
      ctx.stroke();

      ctx.fillStyle = INK_HEX;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 4, eyeY - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mouth (strictly open O-mouth for shocked/panicked, firm flat/downturned for serious/focused)
  ctx.strokeStyle = INK_HEX;
  ctx.lineWidth = 11;
  ctx.lineCap = "round";

  if (expression === "panicked") {
    ctx.fillStyle = "#450a0a";
    ctx.beginPath();
    ctx.ellipse(256, 344, 24, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();
  } else if (expression === "shocked") {
    ctx.fillStyle = "#450a0a";
    ctx.beginPath();
    ctx.ellipse(256, 340, 18, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.stroke();
  } else if (expression === "serious" || expression === "focused") {
    ctx.beginPath();
    ctx.moveTo(222, 336);
    ctx.quadraticCurveTo(256, 322, 290, 336);
    ctx.stroke();
  } else {
    // Neutral flat line (never an accidental smile)
    ctx.beginPath();
    ctx.moveTo(228, 332);
    ctx.lineTo(284, 332);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNightBuildingWindowTex(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#09101d";
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 20; y < 490; y += 22) {
    for (let x = 16; x < 236; x += 26) {
      const n = Math.abs(Math.sin(seed * 73.1 + x * 11.7 + y * 5.3));
      if (n > 0.36) {
        ctx.fillStyle =
          n > 0.86 ? "#fbbf24" : n > 0.65 ? "#38bdf8" : "#cbd5e1";
        ctx.fillRect(x, y, 14, 10);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
