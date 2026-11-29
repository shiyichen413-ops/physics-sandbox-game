// Topple Lab — shots.js
// Deterministic screenshot scenes. One job: given a shot name,
// build the scene with the real parts, step the REAL physics a
// fixed number of steps, and leave the world ready to render one
// frame. Same seed -> same picture, every run.
//
//   ?shot=start&seed=1 -> neat tower + bridge + star perch
//   ?shot=play&seed=1  -> tower mid-collapse, parts flying
//   ?shot=end&seed=1   -> vehicle mid-flight off the ramp

import { FIELD } from "./config.js";
import { explode, stepWorld } from "./physics.js";
import {
  buildBridge,
  buildPerch,
  buildTower,
  buildVehicle,
  spawnBall,
} from "./parts.js";

export function stageShot(world, name, seed = 1) {
  if (name === "start") {
    // A tidy built scene: tower, bridge and the star on its perch.
    buildTower(world, 330, seed);
    buildBridge(world, seed);
    buildPerch(world);
    // A short settle so nothing floats; the stack is built exact,
    // so it stays neat.
    for (let i = 0; i < 12; i++) stepWorld(world, 1 / 60);
  } else if (name === "play") {
    // Same build, then a bomb goes off at the tower's base and the
    // whole thing comes down while a ball is flung across.
    buildTower(world, 330, seed);
    buildBridge(world, seed);
    buildPerch(world);
    for (let i = 0; i < 20; i++) stepWorld(world, 1 / 60);
    explode(world, 330, 560);
    const flung = spawnBall(world, 180, 240, 1.2, "rubber");
    flung.vx = 620;
    flung.vy = -160;
    // ~1.1s of collapse: planks airborne, balls rolling, tower
    // half-fallen — motion reads clearly in a still frame.
    for (let i = 0; i < 66; i++) stepWorld(world, 1 / 60);
  } else if (name === "end") {
    // The vehicle launches off the ramp; a bomb bursts behind it.
    const chassis = buildVehicle(world, seed);
    chassis.vx = 560;
    chassis.vy = -320;
    chassis.w = 0.4;
    for (const b of world.bodies) {
      if (b.kind === "wheel") {
        b.vx = 560;
        b.vy = -300;
        b.w = 9;
      }
    }
    buildPerch(world);
    for (let i = 0; i < 20; i++) stepWorld(world, 1 / 60);
    explode(world, 240, 600);
    // ~0.33s more of flight: the vehicle is still airborne over
    // the ramp, bomb dust still in the air.
    for (let i = 0; i < 20; i++) stepWorld(world, 1 / 60);
  } else {
    // Unknown shot: fall back to the start scene.
    buildTower(world, 330, seed);
    buildPerch(world);
  }
  return world;
}

// The play area is 1280x720; the page reserves the top 80px for
// the DOM toolbar, so the canvas is exactly the field.
export function shotCanvasSize() {
  return { width: FIELD.canvasWidth, height: FIELD.canvasHeight };
}
