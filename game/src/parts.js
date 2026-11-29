// Topple Lab — parts.js
// Spawn helpers and preset scenes. One job: turn a tool + a
// material + a position into a body (or a whole built scene).

import { MATERIALS, PALETTE, PRESETS, SPAWN, STAR } from "./config.js";
import { addBody, makeBody } from "./physics.js";
import { mulberry32, range } from "./random.js";

function materialProps(material) {
  const m = MATERIALS[material] || MATERIALS.wood;
  return {
    density: m.density,
    restitution: m.restitution,
    friction: m.friction,
    color: m.color,
    dark: m.dark,
    light: m.light,
  };
}

export function spawnBox(world, x, y, size, material, angle = 0) {
  const s = SPAWN.box * size;
  return addBody(
    world,
    makeBody({
      shape: "box",
      x,
      y,
      angle,
      hw: s / 2,
      hh: s / 2,
      ...materialProps(material),
      kind: "part",
    })
  );
}

export function spawnBall(world, x, y, size, material = "rubber") {
  const r = SPAWN.ball * size;
  const mat = material === "wood" ? "rubber" : material;
  return addBody(
    world,
    makeBody({
      shape: "circle",
      x,
      y,
      r,
      ...materialProps(mat),
      color: PALETTE.ball,
      dark: PALETTE.ballDark,
      light: "#ff9a86",
      kind: "ball",
    })
  );
}

export function spawnPlank(world, x, y, size, material, angle = 0) {
  return addBody(
    world,
    makeBody({
      shape: "box",
      x,
      y,
      angle,
      hw: (SPAWN.plankW * size) / 2,
      hh: (SPAWN.plankH * size) / 2,
      ...materialProps(material),
      kind: "part",
    })
  );
}

export function spawnWheel(world, x, y, size, material = "steel") {
  const r = SPAWN.wheel * size;
  return addBody(
    world,
    makeBody({
      shape: "circle",
      x,
      y,
      r,
      ...materialProps(material),
      color: "#5b6b84",
      dark: "#39445c",
      light: "#93a3bd",
      kind: "wheel",
    })
  );
}

export function spawnStar(world, x = STAR.perchX, y = STAR.perchY) {
  const star = addBody(
    world,
    makeBody({
      shape: "circle",
      x,
      y,
      r: STAR.radius,
      density: 0.9,
      restitution: 0.35,
      friction: 0.5,
      color: PALETTE.star,
      dark: PALETTE.starDark,
      light: "#ffe98a",
      kind: "star",
    })
  );
  world.starStart = { x, y };
  return star;
}

// A neat tower: stacked boxes with plank floors and a ball on top.
// Exact stacking: each layer's centre is computed from the running
// top edge so nothing starts overlapped or floating.
export function buildTower(world, cx = PRESETS.towerX, seed = 1) {
  const rand = mulberry32(seed);
  const mats = ["wood", "steel", "rubber", "ice"];
  let topY = PRESETS.towerBaseY; // 680, the ground line
  const boxes = [];
  const sizes = [58, 52, 46];
  for (let level = 0; level < 3; level++) {
    const s = sizes[level];
    const n = 3 - level;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * (s + 4);
      const mat = mats[Math.floor(rand() * mats.length)];
      boxes.push(spawnBox(world, x, topY - s / 2, s / 64, mat));
    }
    topY -= s;
    if (level < 2) {
      // Plank floor, 20 tall, resting exactly on this row.
      spawnPlank(world, cx, topY - 10, 1.15, "wood");
      topY -= 20;
    }
  }
  // A coral ball crowns the tower.
  spawnBall(world, cx + range(rand, -8, 8), topY - 31.5, 1.05, "rubber");
  return boxes;
}

// A plank bridge across two pillars, with a ball resting on it.
// Pillars stack exactly: 70.4 + 64 tall, plank on top, ball on that.
export function buildBridge(world, seed = 1) {
  const rand = mulberry32(seed);
  const baseY = PRESETS.towerBaseY;
  const left = 700;
  const right = 940;
  for (const px of [left, right]) {
    spawnBox(world, px, baseY - 35.2, 1.1, "steel"); // top at 609.6
    spawnBox(world, px, 609.6 - 32, 1.0, "steel"); // top at 545.6
  }
  spawnPlank(world, (left + right) / 2, 545.6 - 10, 1.9, "wood"); // top 525.6
  spawnBall(world, (left + right) / 2 + range(rand, -20, 20), 525.6 - 30, 1.0, "rubber");
}

// A ramp on the left and a little vehicle: plank chassis, two
// wheels, one crate of cargo on top. Wheels are jointed to the
// chassis so the vehicle holds together in flight.
export function buildVehicle(world, seed = 1) {
  const rand = mulberry32(seed);
  const ramp = makeBody({
    shape: "box",
    x: PRESETS.rampX + 90,
    y: PRESETS.rampY - 40,
    angle: -0.38,
    hw: 130,
    hh: 12,
    isStatic: true,
    restitution: 0.1,
    friction: 0.4,
    color: "#8a6a3c",
    dark: "#6b4f2a",
    light: "#b08d55",
    kind: "part",
  });
  addBody(world, ramp);
  const cx = 430;
  const cy = 520;
  const chassis = spawnPlank(world, cx, cy, 1.25, "wood");
  const wheelL = spawnWheel(world, cx - 52, cy + 26, 1.0, "steel");
  const wheelR = spawnWheel(world, cx + 52, cy + 26, 1.0, "steel");
  world.joints.push(
    { a: chassis, b: wheelL, rest: Math.hypot(52, 26) },
    { a: chassis, b: wheelR, rest: Math.hypot(52, 26) }
  );
  spawnBox(world, cx + range(rand, -6, 6), cy - 42, 0.8, "rubber");
  return chassis;
}

// The star's perch: a small two-box pillar with the star on top.
// Exact stacking: 67.2 + 60.8 tall, plank on top (top at 534),
// star resting on the plank (centre 512).
export function buildPerch(world) {
  spawnBox(world, STAR.perchX, PRESETS.towerBaseY - 33.6, 1.05, "steel");
  spawnBox(world, STAR.perchX, 612.8 - 30.4, 0.95, "steel");
  spawnPlank(world, STAR.perchX, 552 - 9, 0.9, "wood");
  spawnStar(world);
}

// A hanging rope: three small links joined by distance joints,
// anchored to a static point so it swings.
export function buildRope(world, ax, ay, links = 4) {
  const linkH = 34;
  let prev = makeBody({
    shape: "circle",
    x: ax,
    y: ay,
    r: 6,
    isStatic: true,
    kind: "part",
    color: "#e8e0c8",
  });
  addBody(world, prev);
  const bodies = [prev];
  for (let i = 1; i <= links; i++) {
    const b = spawnBall(world, ax, ay + i * linkH, 0.55, "wood");
    b.color = "#e8e0c8";
    b.dark = "#b8ad8a";
    b.light = "#fff6da";
    world.joints.push({ a: prev, b, rest: linkH });
    prev = b;
    bodies.push(b);
  }
  return bodies;
}
