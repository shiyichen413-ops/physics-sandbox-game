// Topple Lab — render.js
// Canvas drawing. One job: make the physics read true on screen
// — warm workshop backdrop, material shading with weight, dust
// and speed streaks, a big readable HUD, and the ghost preview.

import { FIELD, MATERIALS, PALETTE } from "./config.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.canvasHeight);
  g.addColorStop(0, PALETTE.backdropTop);
  g.addColorStop(1, PALETTE.backdropBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.canvasWidth, FIELD.canvasHeight);
  // Workshop grid.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.canvasWidth; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.canvasHeight);
  }
  for (let y = 0; y <= FIELD.canvasHeight; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.canvasWidth, y);
  }
  ctx.stroke();
  // Ground slab with a lighter top edge.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.canvasWidth, FIELD.canvasHeight - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.canvasWidth, 6);
}

function drawBox(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  // Soft drop shadow.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  roundRect(ctx, -b.hw + 3, -b.hh + 5, b.hw * 2, b.hh * 2, 6);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, -b.hh, 0, b.hh);
  grad.addColorStop(0, b.light);
  grad.addColorStop(0.5, b.color);
  grad.addColorStop(1, b.dark);
  ctx.fillStyle = grad;
  roundRect(ctx, -b.hw, -b.hh, b.hw * 2, b.hh * 2, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Material texture: wood grain, steel rivets, rubber tread.
  if (b.material === "wood") {
    ctx.strokeStyle = "rgba(120,70,10,0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-b.hw + 6, 0);
    ctx.lineTo(b.hw - 6, 0);
    ctx.stroke();
  } else if (b.material === "steel") {
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    for (const [rx, ry] of [[-b.hw + 9, -b.hh + 9], [b.hw - 9, -b.hh + 9], [-b.hw + 9, b.hh - 9], [b.hw - 9, b.hh - 9]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.material === "rubber") {
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -b.hw + 10; x < b.hw - 6; x += 14) {
      ctx.moveTo(x, -b.hh + 5);
      ctx.lineTo(x + 6, b.hh - 5);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCircle(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  // Shadow ellipse on the ground when close to it.
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 3, b.r * 0.95, b.r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.35, b.r * 0.1, 0, 0, b.r);
  grad.addColorStop(0, b.light);
  grad.addColorStop(0.6, b.color);
  grad.addColorStop(1, b.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  if (b.kind === "wheel") {
    // Hub + spokes so rolling reads clearly.
    ctx.strokeStyle = "rgba(20,26,38,0.75)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (b.r - 5), Math.sin(a) * (b.r - 5));
    }
    ctx.stroke();
    ctx.fillStyle = "#e8e0c8";
    ctx.beginPath();
    ctx.arc(0, 0, b.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === "star") {
    drawStarShape(ctx, 0, 0, b.r, "#ffe98a");
  } else {
    // Gloss highlight on balls.
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.32, -b.r * 0.38, b.r * 0.28, b.r * 0.18, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStarShape(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(120,80,0,0.6)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawJoints(ctx, world) {
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 3;
  for (const j of world.joints) {
    ctx.beginPath();
    ctx.moveTo(j.a.x, j.a.y);
    ctx.lineTo(j.b.x, j.b.y);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpeedStreaks(ctx, world) {
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const b of world.bodies) {
    if (b.isStatic) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 520) continue;
    const nx = b.vx / speed;
    const ny = b.vy / speed;
    ctx.moveTo(b.x - nx * 34, b.y - ny * 34);
    ctx.lineTo(b.x - nx * 8, b.y - ny * 8);
  }
  ctx.stroke();
}

function drawGhost(ctx, input) {
  const { pointer, drag } = input.state;
  if (!pointer.inside || drag) return;
  const shape = input.ghostShape?.();
  if (!shape) return;
  const mat = MATERIALS[input.state.material] || MATERIALS.wood;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.translate(pointer.x, pointer.y);
  if (shape.angle) ctx.rotate(shape.angle);
  ctx.fillStyle = mat.color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  if (shape.shape === "box") {
    roundRect(ctx, -shape.hw, -shape.hh, shape.hw * 2, shape.hh * 2, 6);
  } else {
    ctx.arc(0, 0, shape.r, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDragArrow(ctx, input) {
  const d = input.state.drag;
  if (!d) return;
  const dx = d.x1 - d.x0;
  const dy = d.y1 - d.y0;
  if (Math.hypot(dx, dy) < 14) return;
  ctx.save();
  ctx.strokeStyle = PALETTE.accent;
  ctx.fillStyle = PALETTE.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(d.x0, d.y0);
  ctx.lineTo(d.x1, d.y1);
  ctx.stroke();
  const a = Math.atan2(dy, dx);
  ctx.beginPath();
  ctx.moveTo(d.x1, d.y1);
  ctx.lineTo(d.x1 - 16 * Math.cos(a - 0.4), d.y1 - 16 * Math.sin(a - 0.4));
  ctx.lineTo(d.x1 - 16 * Math.cos(a + 0.4), d.y1 - 16 * Math.sin(a + 0.4));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHUD(ctx, world, input) {
  ctx.save();
  ctx.textBaseline = "top";
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.fillText("TOPPLE LAB", 28, 20);
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText("build it · fling it · watch it fall", 30, 72);
  // Counters on the right.
  const parts = world.bodies.filter((b) => b.kind !== "ground").length;
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText(`Parts ${parts}`, FIELD.canvasWidth - 28, 24);
  const starText = world.starToppled ? "★ Star toppled!" : "☆ Knock the star off its perch";
  ctx.fillStyle = world.starToppled ? PALETTE.star : PALETTE.muted;
  ctx.font = "22px system-ui, sans-serif";
  ctx.fillText(starText, FIELD.canvasWidth - 28, 60);
  if (world.paused) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(20,24,34,0.55)";
    ctx.fillRect(0, 300, FIELD.canvasWidth, 64);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText("PAUSED — press Space to resume", FIELD.canvasWidth / 2, 316);
  }
  if (!world.gravityOn) {
    ctx.textAlign = "left";
    ctx.fillStyle = PALETTE.accent;
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("ZERO-G — parts float", 30, 108);
  }
  ctx.restore();
}

export function render(ctx, world, input) {
  drawBackdrop(ctx);
  // Bomb flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,190,80,${(world.flash * 0.35).toFixed(3)})`;
    ctx.fillRect(0, 0, FIELD.canvasWidth, FIELD.canvasHeight);
  }
  drawJoints(ctx, world);
  for (const b of world.bodies) {
    if (b.kind === "ground") continue;
    if (b.shape === "box") drawBox(ctx, b);
    else drawCircle(ctx, b);
  }
  drawSpeedStreaks(ctx, world);
  drawParticles(ctx, world);
  drawGhost(ctx, input);
  drawDragArrow(ctx, input);
  drawHUD(ctx, world, input);
}
