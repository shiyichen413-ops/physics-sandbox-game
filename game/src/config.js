// Topple Lab — config.js
// Field size, physics constants, material table and palette.
// One job: every tunable number in the game lives here.

export const FIELD = {
  width: 1280,
  height: 800,
  // Toolbar occupies the top of the page (DOM); the canvas play
  // area starts below it. The canvas itself is 1280x720.
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 680,
};

export const PHYSICS = {
  gravity: 980, // px / s^2, Earth-like at this scale
  airDrag: 0.12, // linear damping per second
  angularDrag: 0.25,
  maxSpeed: 1600,
  substeps: 2, // physics substeps per 60fps frame
  jointIterations: 6,
  // Positional correction for overlaps (Baumgarte-style slop).
  correctionPercent: 0.6,
  slop: 0.5,
  bombRadius: 280,
  bombPower: 1500,
  flingScale: 2.4, // drag vector -> launch velocity multiplier
};

// Materials: density drives mass, restitution is bounciness,
// friction is surface grip. Colors are the material identity.
export const MATERIALS = {
  wood: {
    label: "Wood",
    density: 1.0,
    restitution: 0.15,
    friction: 0.55,
    color: "#d9a441",
    dark: "#a97a24",
    light: "#f2c877",
  },
  steel: {
    label: "Steel",
    density: 2.6,
    restitution: 0.25,
    friction: 0.35,
    color: "#7d8ca3",
    dark: "#55637a",
    light: "#aeb9cc",
  },
  rubber: {
    label: "Rubber",
    density: 0.8,
    restitution: 0.72,
    friction: 0.9,
    color: "#e86a8a",
    dark: "#b84a68",
    light: "#ff9db4",
  },
  ice: {
    label: "Ice",
    density: 0.9,
    restitution: 0.3,
    friction: 0.04,
    color: "#7fd4e6",
    dark: "#4aa8c2",
    light: "#c2ecf7",
  },
};

export const PALETTE = {
  backdropTop: "#232a38",
  backdropBottom: "#161b26",
  grid: "rgba(255,255,255,0.05)",
  ground: "#3a4356",
  groundTop: "#4d5a73",
  ball: "#ff6b57",
  ballDark: "#c94a38",
  star: "#ffd94a",
  starDark: "#d9a92c",
  rope: "#e8e0c8",
  particle: "#ffd9a0",
  text: "#f2f0e8",
  muted: "#9aa3b5",
  accent: "#ffd94a",
};

// Spawn sizes (the mouse wheel scales these up and down).
export const SPAWN = {
  box: 64,
  ball: 30,
  plankW: 150,
  plankH: 20,
  wheel: 34,
  minSize: 0.5,
  maxSize: 2.2,
  sizeStep: 0.15,
};

// Challenge: the golden star sits on its perch until knocked off.
export const STAR = {
  radius: 22,
  perchX: 1060,
  perchY: 512, // rests exactly on the perch plank (top at 534)
};

// Preset scenes used by the toolbar and the screenshot shots.
export const PRESETS = {
  towerX: 430,
  towerBaseY: 680,
  rampX: 180,
  rampY: 640,
};
