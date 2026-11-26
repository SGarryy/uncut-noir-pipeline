import * as THREE from "three";
import type { CharacterAction } from "../types";

const INK = "#241726";
const SKIN = "#ffe2c2";
const SKIN_SHADE = "#f2bfa0";
const SUIT = "#253147";
const SUIT_SHADE = "#161e2e";
const SHIRT = "#f1f5f9";
const TIE = "#dc2626";
const HAIR = "#3b2720";

type P2 = [number, number];

function tracePts(ctx: CanvasRenderingContext2D, pts: P2[], close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (close) ctx.closePath();
}

function blobPts(
  cx: number,
  cy: number,
  a: number,
  b: number,
  nTop: number,
  nBot: number,
  egg: number,
  asym: number,
  rot: number,
  n = 72
): P2[] {
  const pts: P2[] = [];
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const e = 2 / (s < 0 ? nTop : nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + egg * Y) * (1 + asym * Math.sign(X));
    const x = a * X;
    const y = b * Y;
    pts.push([cx + x * cosR - y * sinR, cy + x * sinR + y * cosR]);
  }
  return pts;
}

function drawInkRing(
  ctx: CanvasRenderingContext2D,
  pts: P2[],
  w0: number,
  thickAngle: number,
  k = 0.45
) {
  const n = pts.length;
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x / n;
    cy += y / n;
  }
  const out: P2[] = [];
  const inn: P2[] = [];
  for (let i = 0; i < n; i++) {
    const q = pts[i];
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    const h =
      0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thickAngle));
    out.push([q[0] + nx * h, q[1] + ny * h]);
    inn.push([q[0] - nx * h, q[1] - ny * h]);
  }
  ctx.beginPath();
  out.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  inn.reverse().forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill("evenodd");
}

function drawShadedBlob(
  ctx: CanvasRenderingContext2D,
  pts: P2[],
  baseCol: string,
  shadeCol: string,
  lightAngle: number,
  R: number,
  shift = 0.3,
  blurPx = 10
) {
  ctx.save();
  tracePts(ctx, pts, true);
  ctx.clip();
  ctx.fillStyle = shadeCol;
  ctx.fill();
  const dx = Math.cos(lightAngle) * shift * R;
  const dy = Math.sin(lightAngle) * shift * R;
  ctx.filter = `blur(${blurPx}px)`;
  tracePts(
    ctx,
    pts.map(([x, y]) => [x + dx, y + dy]),
    true
  );
  ctx.fillStyle = baseCol;
  ctx.fill();
  ctx.filter = "none";
  ctx.restore();
}

export function createTraderTexture(
  action: CharacterAction,
  isBlinking: boolean,
  typingStep: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 900;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 600, 900);

  const light = -Math.PI * 0.72; // upper-left warm desk key
  const thick = Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
  const headA = 114;
  const headB = 107;
  const W = headA * 2;
  const u = W / 100;

  const isShock = action === "shocked_lean_back";
  const isPanic = action === "panicked_head_grab";
  const isFrantic = action === "frantic_keystrokes";

  const leanDeg = isShock ? -7 : isPanic ? 4 : isFrantic ? 5 : 2;
  const cx = 300;
  const torsoBot = 780;
  const chin = 490;
  const hc = chin - headB;

  ctx.save();
  ctx.translate(cx, torsoBot);
  ctx.rotate((leanDeg * Math.PI) / 180);
  ctx.translate(-cx, -torsoBot);

  // Back/side arms (ink strokes + ink-dot hands per characters.md)
  const armW = 5.4 * u;
  const handR = 5.8 * u;
  const alt = typingStep % 2 === 0 ? 1 : -1;

  const drawArm = (pts: P2[]) => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    tracePts(ctx, pts, false);
    ctx.strokeStyle = INK;
    ctx.lineWidth = armW;
    ctx.stroke();
    const last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(last[0], last[1], handR, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  };

  if (isPanic) {
    drawArm([
      [cx - 82, chin + 42],
      [cx - 142, hc + 28],
      [cx - 108, hc - 14],
    ]);
    drawArm([
      [cx + 82, chin + 42],
      [cx + 142, hc + 28],
      [cx + 108, hc - 14],
    ]);
  } else if (isShock) {
    drawArm([
      [cx - 84, chin + 42],
      [cx - 140, chin + 135],
      [cx - 155, chin + 85],
    ]);
    drawArm([
      [cx + 84, chin + 42],
      [cx + 140, chin + 135],
      [cx + 155, chin + 85],
    ]);
  } else {
    const dyL = (isFrantic ? 18 : 8) * alt;
    const dyR = (isFrantic ? 18 : 8) * -alt;
    drawArm([
      [cx - 82, chin + 42],
      [cx - 118, chin + 165],
      [cx - 85, chin + 245 + dyL],
    ]);
    drawArm([
      [cx + 82, chin + 42],
      [cx + 118, chin + 165],
      [cx + 85, chin + 245 + dyR],
    ]);
  }

  // Torso bean (suit + shirt V + crimson tie)
  const torsoPts = blobPts(cx, torsoBot - 150, 96, 165, 2.2, 2.6, 0.12, 0.04, 0);
  drawShadedBlob(ctx, torsoPts, SUIT, SUIT_SHADE, light, 96, 0.55, 16);

  ctx.save();
  tracePts(ctx, torsoPts, true);
  ctx.clip();
  // White collar V
  tracePts(
    ctx,
    [
      [cx - 44, chin - 15],
      [cx + 44, chin - 15],
      [cx, chin + 105],
    ],
    true
  );
  ctx.fillStyle = SHIRT;
  ctx.fill();
  // Crimson tie
  tracePts(
    ctx,
    [
      [cx - 11, chin + 8],
      [cx + 11, chin + 8],
      [cx + 16, chin + 155],
      [cx, chin + 178],
      [cx - 16, chin + 155],
    ],
    true
  );
  ctx.fillStyle = TIE;
  ctx.fill();
  ctx.restore();
  drawInkRing(ctx, torsoPts, 5.2 * u, thick);

  // Head bean (H/W 0.94, tapered chin, crescent shade, plum ink ring)
  const headRot = isShock ? -0.06 : isPanic ? 0.07 : 0.03 * alt;
  const headPts = blobPts(cx, hc, headA, headB, 1.75, 2.3, -0.12, 0.07, headRot);
  drawShadedBlob(ctx, headPts, SKIN, SKIN_SHADE, light, headA, 0.3, 10);

  // Hair cap clipped to head crown
  ctx.save();
  tracePts(ctx, headPts, true);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(cx - 6, hc - headB + 32, headA * 1.05, 58, headRot, Math.PI, Math.PI * 2);
  ctx.lineTo(cx + headA, hc - 35);
  ctx.quadraticCurveTo(cx + 20, hc - 72, cx - headA, hc - 25);
  ctx.closePath();
  ctx.fillStyle = HAIR;
  ctx.fill();
  ctx.restore();

  drawInkRing(ctx, headPts, 5.2 * u, thick);

  // Expressive Face (eyes 26u apart, brows -20u, mouth +20u, zero blush/highlights)
  const eyeGap = isShock ? 12 * u : 13 * u;
  const ey = hc + 4;
  const fx = cx + 8;

  for (const side of [-1, 1]) {
    const ex = fx + side * eyeGap;
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineCap = "round";

    if (isBlinking) {
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(ex - 8 * u, ey);
      ctx.lineTo(ex + 8 * u, ey);
      ctx.stroke();
    } else if (isShock) {
      ctx.beginPath();
      ctx.arc(ex, ey, 11 * u, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2.8 * u;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex, ey + 2, 3.4 * u, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    } else if (isPanic) {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.6 * u, 5.2 * u, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Lidded deadpan eyes
      ctx.beginPath();
      ctx.ellipse(ex, ey - u, 7 * u, 6 * u, 0, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 3.8 * u;
      ctx.beginPath();
      ctx.moveTo(ex - 9 * u, ey - u);
      ctx.lineTo(ex + 9 * u, ey - u);
      ctx.stroke();
    }

    // Brows
    const by = ey - 20 * u;
    ctx.lineWidth = 4.2 * u;
    ctx.beginPath();
    if (isShock) {
      ctx.arc(ex, by - 4 * u, 8 * u, Math.PI * 1.15, Math.PI * 1.85);
    } else if (isPanic) {
      ctx.moveTo(ex - side * 8 * u, by - 3 * u);
      ctx.lineTo(ex + side * 8 * u, by + 3 * u);
    } else if (isFrantic) {
      ctx.moveTo(ex - side * 8 * u, by + 3 * u);
      ctx.lineTo(ex + side * 8 * u, by - 3 * u);
    } else {
      ctx.moveTo(ex - side * 8 * u, by);
      ctx.lineTo(ex + side * 8 * u, by - 1.5 * u);
    }
    ctx.stroke();
  }

  // Mouth
  const mx = fx + 4;
  const my = hc + 21 * u;
  ctx.strokeStyle = INK;
  ctx.fillStyle = "#5a1e28";
  ctx.lineWidth = 4 * u;
  ctx.beginPath();
  if (isShock) {
    ctx.ellipse(mx, my + 4, 9 * u, 11 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (isPanic) {
    for (let i = 0; i <= 10; i++) {
      const px = mx - 9 * u + i * 1.8 * u;
      const py = my + Math.sin(i * 1.4) * 2 * u;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else if (isFrantic) {
    ctx.rect(mx - 10 * u, my - 3 * u, 20 * u, 7 * u);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.moveTo(mx - 6 * u, my);
    ctx.lineTo(mx + 6 * u, my - 1.5 * u);
    ctx.stroke();
  }

  // Nervous sweat drop on panic/shock
  if (isPanic || isShock) {
    ctx.beginPath();
    ctx.ellipse(cx + 95, hc - 42, 6, 11, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#9fd4ff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
