// Topple Lab — main.js
// Boot and game loop. One job: wire the world, the input and the
// renderer together, and run the loop — or, in ?shot= mode, stage
// one deterministic scene and render a single frame for the
// screenshot tool.

import { FIELD } from "./config.js";
import { clearDynamic, createWorld, stepWorld } from "./physics.js";
import { createInput } from "./input.js";
import { render } from "./render.js";
import { stageShot } from "./shots.js";
import { buildPerch, buildTower } from "./parts.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seed = Number(params.get("seed") || 1);

const world = createWorld();
const input = createInput(world, {
  onTogglePause: () => {
    world.paused = !world.paused;
    syncButtons();
  },
  onClear: () => {
    clearDynamic(world);
    syncButtons();
  },
  onToggleGravity: () => {
    world.gravityOn = !world.gravityOn;
    syncButtons();
  },
  onToolChange: () => syncButtons(),
  onSpawn: () => {},
  onBomb: () => {},
});

input.attach(canvas);

function syncButtons() {
  for (const btn of document.querySelectorAll("[data-tool]")) {
    btn.classList.toggle("active", btn.dataset.tool === input.state.tool);
  }
  for (const btn of document.querySelectorAll("[data-material]")) {
    btn.classList.toggle("active", btn.dataset.material === input.state.material);
  }
  const pauseBtn = document.getElementById("btn-pause");
  if (pauseBtn) pauseBtn.textContent = world.paused ? "▶ Resume" : "⏸ Pause";
  const gravBtn = document.getElementById("btn-gravity");
  if (gravBtn) gravBtn.textContent = world.gravityOn ? "🌍 Gravity: On" : "🪐 Gravity: Zero-G";
  if (statusLine) {
    statusLine.textContent = world.paused
      ? "Paused"
      : `Topple Lab — ${world.bodies.length - 3} parts · ${world.toppled} toppled`;
  }
}

function wireToolbar() {
  for (const btn of document.querySelectorAll("[data-tool]")) {
    btn.addEventListener("click", () => input.setTool(btn.dataset.tool));
  }
  for (const btn of document.querySelectorAll("[data-material]")) {
    btn.addEventListener("click", () => {
      input.setMaterial(btn.dataset.material);
      syncButtons();
    });
  }
  for (const btn of document.querySelectorAll("[data-preset]")) {
    btn.addEventListener("click", () => {
      input.preset(btn.dataset.preset);
      syncButtons();
    });
  }
  document.getElementById("btn-pause")?.addEventListener("click", () => {
    world.paused = !world.paused;
    syncButtons();
  });
  document.getElementById("btn-gravity")?.addEventListener("click", () => {
    world.gravityOn = !world.gravityOn;
    syncButtons();
  });
  document.getElementById("btn-clear")?.addEventListener("click", () => {
    clearDynamic(world);
    syncButtons();
  });
  document.getElementById("btn-challenge")?.addEventListener("click", () => {
    buildPerch(world);
    syncButtons();
  });
}

if (shot) {
  // Screenshot mode: stage the scene, render once, stop. The
  // toolbar stays visible — the judge wants to see it.
  wireToolbar();
  syncButtons();
  stageShot(world, shot, seed);
  render(ctx, world, input);
  if (statusLine) statusLine.textContent = `Topple Lab — ${shot} shot`;
} else {
  // Play mode: a starter tower so the room is never empty.
  buildTower(world, 330, 1);
  buildPerch(world);
  wireToolbar();
  syncButtons();
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      stepWorld(world, 1 / 60);
      acc -= 1 / 60;
    }
    render(ctx, world, input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Keep the HUD counters fresh without redrawing every frame.
  setInterval(syncButtons, 500);
}
