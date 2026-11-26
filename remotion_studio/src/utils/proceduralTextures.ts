import * as THREE from "three";
import type { ScreenState } from "../types";

export function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b111d";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#162238";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 64) {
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
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkylineTexture(seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#080d17";
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 24; y < 490; y += 22) {
    for (let x = 18; x < 232; x += 26) {
      const h = Math.abs(Math.sin(seed * 91.7 + x * 13.1 + y * 7.3));
      if (h > 0.42) {
        ctx.fillStyle = h > 0.85 ? "#fbbf24" : h > 0.65 ? "#2dd4bf" : "#1e3a5f";
        ctx.fillRect(x, y, 14, 10);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMonitorTexture(
  screenState: ScreenState,
  stepBucket: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#070b13";
  ctx.fillRect(0, 0, 512, 320);

  // Subtle grid
  ctx.strokeStyle = "rgba(51, 65, 85, 0.32)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  if (screenState === "fake_password") {
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 42, 416, 236);
    ctx.fillStyle = "rgba(245, 158, 11, 0.14)";
    ctx.fillRect(48, 42, 416, 48);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 20px monospace";
    ctx.fillText("SYS // OVERRIDE TERMINAL", 68, 74);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "18px monospace";
    ctx.fillText("USER: ADMIN_BACKOFFICE", 68, 134);
    ctx.fillText("PASS: **************", 68, 174);
    ctx.fillStyle = stepBucket % 2 === 0 ? "#ef4444" : "#f59e0b";
    ctx.fillRect(68, 206, 280, 42);
    ctx.fillStyle = "#090d16";
    ctx.font = "bold 20px monospace";
    ctx.fillText("BYPASS GRANTED", 118, 234);
  } else if (screenState === "margin_call" || screenState === "loss_counter") {
    ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 488, 296);

    // Plunging crash line
    ctx.beginPath();
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 5;
    const pts = [
      [34, 80],
      [110, 96],
      [190, 120],
      [270, 175],
      [350, 238],
      [472, 286],
    ];
    pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 22px monospace";
    ctx.fillText(
      screenState === "margin_call" ? "MARGIN CALL // ALERT" : "NET EXPOSURE",
      34,
      54
    );
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 44px monospace";
    ctx.fillText("-$7,200,000,000", 34, 152);
  } else {
    // Normal ticker candlesticks
    ctx.fillStyle = "#2dd4bf";
    ctx.font = "bold 18px monospace";
    ctx.fillText("DAX / EUROSTOXX LIVE DESK", 24, 34);
    for (let i = 0; i < 14; i++) {
      const x = 30 + i * 32;
      const up = (i + stepBucket) % 3 !== 0;
      const h = 38 + ((i * 23 + stepBucket * 11) % 110);
      const y = 250 - h - ((i * 13) % 50);
      ctx.fillStyle = up ? "#10b981" : "#ef4444";
      ctx.fillRect(x, y, 16, h);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallBoardTexture(
  screenState: ScreenState,
  progress: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#060911";
  ctx.fillRect(0, 0, 1024, 256);

  const isRed = screenState === "margin_call" || screenState === "loss_counter";
  ctx.strokeStyle = isRed ? "#ef4444" : "#2dd4bf";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 1008, 240);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 26px monospace";
  ctx.fillText(
    isRed ? "GLOBAL RISK MONITOR // EXPOSURE BREACH" : "TRADING FLOOR // LIVE DESK FEED",
    36,
    56
  );

  if (isRed) {
    const lossB = (7.2 * Math.max(0.25, progress)).toFixed(2);
    ctx.fillStyle = "#ef4444";
    ctx.font = "bold 92px monospace";
    ctx.fillText(`-$${lossB} BILLION`, 36, 174);
  } else {
    ctx.fillStyle = "#2dd4bf";
    ctx.font = "bold 68px monospace";
    ctx.fillText(
      screenState === "fake_password" ? "AUTH OVERRIDE ACTIVE" : "LIQUIDITY: +$49.0B",
      36,
      166
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createServerRackTexture(stepBucket: number, seed: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b0f18";
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 16; y < 496; y += 28) {
    ctx.fillStyle = "#161f30";
    ctx.fillRect(14, y, 228, 20);
    for (let x = 26; x < 220; x += 22) {
      const active = ((x + y + stepBucket * 7 + seed) % 5) === 0;
      const red = ((x + y + seed) % 7) === 0;
      ctx.fillStyle = active ? (red ? "#ef4444" : "#2dd4bf") : "#1e293b";
      ctx.fillRect(x, y + 6, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
