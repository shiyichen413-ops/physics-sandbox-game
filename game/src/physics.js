// Topple Lab — physics.js
// Hand-written 2D impulse physics engine: no library.
// Bodies are AABB-oriented boxes or circles. Collisions use SAT
// for box-box, closest-point for circle-box, and plain distance
// for circle-circle. Impulses carry restitution and Coulomb
// friction. Rope joints are distance constraints solved by
// relaxation. One job: make things fall, stack, roll and bounce.

import { FIELD, PHYSICS } from "./config.js";

let nextId = 1;

export function makeBody(opts) {
  const b = {
    id: nextId++,
    shape: opts.shape, // "box" | "circle"
    x: opts.x,
    y: opts.y,
    angle: opts.angle || 0,
    vx: opts.vx || 0,
    vy: opts.vy || 0,
    w: 0, // angular velocity, rad/s
    restitution: opts.restitution ?? 0.2,
    friction: opts.friction ?? 0.5,
    material: opts.material || "wood",
    color: opts.color || "#d9a441",
    dark: opts.dark || "#a97a24",
    light: opts.light || "#f2c877",
    isStatic: !!opts.isStatic,
    kind: opts.kind || "part", // part | ball | wheel | star | ground
    dead: false,
  };
  if (b.shape === "box") {
    b.hw = opts.hw;
    b.hh = opts.hh;
    b.r = Math.hypot(b.hw, b.hh);
  } else {
    b.r = opts.r;
    b.hw = opts.r;
    b.hh = opts.r;
  }
  // Mass from area x density; static bodies get infinite mass.
  const area =
    b.shape === "box" ? 4 * b.hw * b.hh : Math.PI * b.r * b.r;
  const density = opts.density ?? 1;
  b.mass = b.isStatic ? Infinity : (area * density) / 1000;
  b.invMass = b.isStatic ? 0 : 1 / b.mass;
  // Moment of inertia: box (m/12)(w^2+h^2), disc (m/2)r^2.
  const inertia =
    b.shape === "box"
      ? (b.mass * (4 * b.hw * b.hw + 4 * b.hh * b.hh)) / 12
      : (b.mass * b.r * b.r) / 2;
  b.invI = b.isStatic || inertia === 0 ? 0 : 1 / inertia;
  return b;
}

// World corners of a box, clockwise from top-left.
export function boxVerts(b) {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  const { hw, hh } = b;
  const pts = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  return pts.map(([px, py]) => ({
    x: b.x + px * c - py * s,
    y: b.y + px * s + py * c,
  }));
}

function projectOnto(verts, ax, ay) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of verts) {
    const d = v.x * ax + v.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return [min, max];
}

// SAT test between two boxes. Returns {nx, ny, depth} or null.
function boxBox(a, b) {
  const va = boxVerts(a);
  const vb = boxVerts(b);
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle);
    const s = Math.sin(body.angle);
    axes.push([c, s]);
    axes.push([-s, c]);
  }
  let bestDepth = Infinity;
  let bestAxis = null;
  for (const [ax, ay] of axes) {
    const [mina, maxa] = projectOnto(va, ax, ay);
    const [minb, maxb] = projectOnto(vb, ax, ay);
    const overlap = Math.min(maxa, maxb) - Math.max(mina, minb);
    if (overlap <= 0) return null;
    if (overlap < bestDepth) {
      bestDepth = overlap;
      bestAxis = [ax, ay];
    }
  }
  // Normal must point from a towards b.
  let [nx, ny] = bestAxis;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { nx, ny, depth: bestDepth };
}

// Closest point on a box to a circle centre; returns contact or null.
function circleBox(circle, box) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const cx = Math.max(-box.hw, Math.min(box.hw, lx));
  const cy = Math.max(-box.hh, Math.min(box.hh, ly));
  // World-space closest point.
  const wc = Math.cos(box.angle);
  const ws = Math.sin(box.angle);
  const wx = box.x + cx * wc - cy * ws;
  const wy = box.y + cx * ws + cy * wc;
  let nx = circle.x - wx;
  let ny = circle.y - wy;
  let dist = Math.hypot(nx, ny);
  if (dist >= circle.r) return null;
  if (dist < 1e-6) {
    // Centre inside the box: push out along the shallowest axis.
    const px = box.hw - Math.abs(lx);
    const py = box.hh - Math.abs(ly);
    if (px < py) {
      nx = lx >= 0 ? 1 : -1;
      ny = 0;
      dist = px;
    } else {
      nx = 0;
      ny = ly >= 0 ? 1 : -1;
      dist = py;
    }
    // Rotate the local normal back to world space.
    const rx = nx * wc - ny * ws;
    const ry = nx * ws + ny * wc;
    return { nx: rx, ny: ry, depth: circle.r + dist };
  }
  nx /= dist;
  ny /= dist;
  return { nx, ny, depth: circle.r - dist };
}

function circleCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const sum = a.r + b.r;
  if (dist >= sum || dist < 1e-6) return null;
  return { nx: dx / dist, ny: dy / dist, depth: sum - dist };
}

function collidePair(a, b) {
  if (a.isStatic && b.isStatic) return;
  let contact = null;
  if (a.shape === "box" && b.shape === "box") contact = boxBox(a, b);
  else if (a.shape === "circle" && b.shape === "circle") contact = circleCircle(a, b);
  else if (a.shape === "circle" && b.shape === "box") {
    contact = circleBox(a, b);
    if (contact) {
      contact.nx = -contact.nx;
      contact.ny = -contact.ny;
    }
  } else if (a.shape === "box" && b.shape === "circle") {
    contact = circleBox(b, a);
  }
  if (!contact) return;
  resolveImpulse(a, b, contact);
}

// Contact point: midpoint of the overlap, approximated by the
// centre of the lighter body pulled towards the heavier one.
function contactPoint(a, b, contact) {
  const t = a.invMass + b.invMass === 0 ? 0.5 : a.invMass / (a.invMass + b.invMass);
  return {
    x: a.x + (b.x - a.x) * t - contact.nx * contact.depth * 0.25,
    y: a.y + (b.y - a.y) * t - contact.ny * contact.depth * 0.25,
  };
}

function resolveImpulse(a, b, contact) {
  const { nx, ny, depth } = contact;
  const p = contactPoint(a, b, contact);
  const rax = p.x - a.x;
  const ray = p.y - a.y;
  const rbx = p.x - b.x;
  const rby = p.y - b.y;
  const va = { x: a.vx - a.w * ray, y: a.vy + a.w * rax };
  const vb = { x: b.vx - b.w * rby, y: b.vy + b.w * rbx };
  const rvx = vb.x - va.x;
  const rvy = vb.y - va.y;
  const vn = rvx * nx + rvy * ny;
  const e = Math.min(a.restitution, b.restitution);
  const rnA = rax * ny - ray * nx;
  const rnB = rbx * ny - rby * nx;
  const massSum =
    a.invMass + b.invMass + rnA * rnA * a.invI + rnB * rnB * b.invI;
  if (massSum === 0) return;
  // Normal impulse (only when approaching).
  if (vn < 0) {
    const j = (-(1 + e) * vn) / massSum;
    const ix = j * nx;
    const iy = j * ny;
    a.vx -= ix * a.invMass;
    a.vy -= iy * a.invMass;
    a.w -= (rax * iy - ray * ix) * a.invI;
    b.vx += ix * b.invMass;
    b.vy += iy * b.invMass;
    b.w += (rbx * iy - rby * ix) * b.invI;
    // Friction impulse, clamped by Coulomb's law.
    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const mu = Math.sqrt(a.friction * b.friction);
    let jt = (-vt / massSum) * 0.8;
    const maxFriction = j * mu;
    jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
    const fx = jt * tx;
    const fy = jt * ty;
    a.vx -= fx * a.invMass;
    a.vy -= fy * a.invMass;
    a.w -= (rax * fy - ray * fx) * a.invI;
    b.vx += fx * b.invMass;
    b.vy += fy * b.invMass;
    b.w += (rbx * fy - rby * fx) * b.invI;
  }
  // Positional correction so stacks stop sinking.
  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0) {
    const corr =
      (Math.max(depth - PHYSICS.slop, 0) / totalInv) * PHYSICS.correctionPercent;
    a.x -= nx * corr * a.invMass;
    a.y -= ny * corr * a.invMass;
    b.x += nx * corr * b.invMass;
    b.y += ny * corr * b.invMass;
  }
}

// A rope joint: two bodies held at a fixed distance.
export function makeJoint(a, b, slack = 0) {
  return {
    a,
    b,
    rest: Math.hypot(b.x - a.x, b.y - a.y) + slack,
  };
}

function solveJoints(world) {
  for (let iter = 0; iter < PHYSICS.jointIterations; iter++) {
    for (const j of world.joints) {
      const dx = j.b.x - j.a.x;
      const dy = j.b.y - j.a.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1e-6) continue;
      const diff = (dist - j.rest) / dist;
      const totalInv = j.a.invMass + j.b.invMass;
      if (totalInv === 0) continue;
      const ka = j.a.invMass / totalInv;
      const kb = j.b.invMass / totalInv;
      j.a.x += dx * diff * ka;
      j.a.y += dy * diff * ka;
      j.b.x -= dx * diff * kb;
      j.b.y -= dy * diff * kb;
    }
  }
}

// Bomb: radial impulse + flash + dust. Returns the bodies it hit.
export function explode(world, x, y) {
  const hit = [];
  for (const b of world.bodies) {
    if (b.isStatic || b.dead) continue;
    const dx = b.x - x;
    const dy = b.y - y;
    const dist = Math.hypot(dx, dy);
    const reach = PHYSICS.bombRadius + b.r;
    if (dist >= reach) continue;
    const falloff = 1 - dist / reach;
    const dir = dist < 1e-6 ? { x: 0, y: -1 } : { x: dx / dist, y: dy / dist };
    const power = PHYSICS.bombPower * falloff;
    b.vx += dir.x * power * b.invMass * 12;
    b.vy += dir.y * power * b.invMass * 12 - 120 * falloff;
    b.w += (Math.random() - 0.5) * 6 * falloff;
    hit.push(b);
  }
  // Flash + debris particles.
  world.flash = 1;
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 120 + Math.random() * 520;
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 120,
      life: 0.5 + Math.random() * 0.7,
      maxLife: 1.2,
      size: 2 + Math.random() * 5,
      color: i % 3 === 0 ? "#ff8a3c" : i % 3 === 1 ? "#ffd94a" : "#8a8f9e",
    });
  }
  return hit;
}

export function createWorld() {
  const world = {
    bodies: [],
    joints: [],
    particles: [],
    gravityOn: true,
    gravity: PHYSICS.gravity,
    paused: false,
    flash: 0,
    toppled: 0,
    starToppled: false,
    starStart: null,
    time: 0,
    impacts: 0, // counted hard hits, for the HUD
  };
  // Ground and side walls as static boxes.
  const ground = makeBody({
    shape: "box",
    x: FIELD.width / 2,
    y: FIELD.groundY + 40,
    hw: FIELD.width / 2 + 60,
    hh: 40,
    isStatic: true,
    restitution: 0.1,
    friction: 0.8,
    kind: "ground",
    color: "#3a4356",
  });
  const leftWall = makeBody({
    shape: "box",
    x: -40,
    y: FIELD.height / 2,
    hw: 40,
    hh: FIELD.height,
    isStatic: true,
    kind: "ground",
  });
  const rightWall = makeBody({
    shape: "box",
    x: FIELD.width + 40,
    y: FIELD.height / 2,
    hw: 40,
    hh: FIELD.height,
    isStatic: true,
    kind: "ground",
  });
  world.bodies.push(ground, leftWall, rightWall);
  return world;
}

export function addBody(world, body) {
  world.bodies.push(body);
  return body;
}

export function removeBody(world, body) {
  body.dead = true;
  world.bodies = world.bodies.filter((b) => b !== body);
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
}

function stepBodies(world, dt) {
  const g = world.gravityOn ? world.gravity : 0;
  for (const b of world.bodies) {
    if (b.isStatic || b.dead) continue;
    b.vy += g * dt;
    // Light air drag keeps speeds sane.
    const drag = Math.max(0, 1 - PHYSICS.airDrag * dt);
    b.vx *= drag;
    b.vy *= drag;
    b.w *= Math.max(0, 1 - PHYSICS.angularDrag * dt);
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > PHYSICS.maxSpeed) {
      b.vx *= PHYSICS.maxSpeed / speed;
      b.vy *= PHYSICS.maxSpeed / speed;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.w * dt;
    // Ceiling: keep parts in the room.
    if (b.y - b.r < 4 && b.vy < 0) {
      b.y = 4 + b.r;
      b.vy = Math.abs(b.vy) * b.restitution;
    }
  }
  // Narrow phase: every pair, every substep.
  const list = world.bodies;
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      collidePair(list[i], list[j]);
    }
  }
  solveJoints(world);
}

function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.vy += PHYSICS.gravity * 0.4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.y > FIELD.groundY) {
      p.y = FIELD.groundY;
      p.vy = 0;
      p.vx *= 0.8;
    }
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 3);
}

// How many player-built parts are in the world (excludes walls).
export function countParts(world) {
  return world.bodies.filter((b) => b.kind !== "ground").length;
}

// Remove every non-static body and joint; keep the room itself.
export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.isStatic);
  world.joints = [];
  world.particles = [];
  world.starToppled = false;
  world.starStart = null;
  world.flash = 0;
}

// One fixed step; callers run this at 60Hz.
export function stepWorld(world, dt = 1 / 60) {
  if (world.paused) return;
  world.time += dt;
  const sub = PHYSICS.substeps;
  const sdt = dt / sub;
  for (let i = 0; i < sub; i++) stepBodies(world, sdt);
  stepParticles(world, dt);
  // Star challenge: the star counts as toppled once it leaves its perch.
  if (world.starStart && !world.starToppled) {
    const star = world.bodies.find((b) => b.kind === "star");
    if (star) {
      const moved =
        Math.abs(star.x - world.starStart.x) > 34 ||
        star.y - world.starStart.y > 46;
      if (moved) {
        world.starToppled = true;
        world.toppled += 1;
      }
    }
  }
}
