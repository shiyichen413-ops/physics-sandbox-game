// Topple Lab — input.js
// Toolbar state and pointer handling. One job: turn mouse and
// keyboard gestures into spawns, drags and flings.
//
// Tools: box | ball | plank | wheel | rope | bomb | grab
// Click spawns the selected part; drag-and-release flings it.
// Dragging an existing body grabs and throws it instead.
// R rotates the ghost preview, the wheel scales the spawn size.

import { FIELD, SPAWN } from "./config.js";
import { explode, removeBody } from "./physics.js";
import {
  buildBridge,
  buildPerch,
  buildRope,
  buildTower,
  buildVehicle,
  spawnBall,
  spawnBox,
  spawnPlank,
  spawnWheel,
} from "./parts.js";

export const TOOLS = ["box", "ball", "plank", "wheel", "rope", "bomb", "grab"];

export function createInput(world, hooks) {
  const state = {
    tool: "box",
    material: "wood",
    size: 1,
    ghostAngle: 0,
    drag: null, // {x0,y0,x1,y1,body}
    pointer: { x: 0, y: 0, inside: false },
  };

  function canvasPos(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.canvasWidth,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.canvasHeight,
    };
  }

  function bodyAt(world, x, y) {
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      const b = world.bodies[i];
      if (b.isStatic || b.kind === "ground" || b.dead) continue;
      if (b.shape === "circle") {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 6) return b;
      } else {
        const c = Math.cos(-b.angle);
        const s = Math.sin(-b.angle);
        const dx = x - b.x;
        const dy = y - b.y;
        const lx = dx * c - dy * s;
        const ly = dx * s + dy * c;
        if (Math.abs(lx) <= b.hw + 6 && Math.abs(ly) <= b.hh + 6) return b;
      }
    }
    return null;
  }

  function spawnAt(x, y) {
    const { tool, material, size, ghostAngle } = state;
    if (tool === "bomb") {
      explode(world, x, y);
      hooks.onBomb?.(x, y);
      return null;
    }
    if (tool === "rope") {
      buildRope(world, x, y, 4);
      return null;
    }
    if (tool === "grab") return null;
    const makers = {
      box: () => spawnBox(world, x, y, size, material, ghostAngle),
      ball: () => spawnBall(world, x, y, size, material),
      plank: () => spawnPlank(world, x, y, size, material, ghostAngle),
      wheel: () => spawnWheel(world, x, y, size, material),
    };
    const body = makers[tool]?.();
    if (body) hooks.onSpawn?.(body);
    return body;
  }

  function attach(canvas) {
    canvas.addEventListener("pointerdown", (event) => {
      const p = canvasPos(event, canvas);
      const grabbed = bodyAt(world, p.x, p.y);
      state.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, body: grabbed };
      if (grabbed) {
        grabbed.vx = 0;
        grabbed.vy = 0;
        grabbed.w = 0;
      }
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener("pointermove", (event) => {
      const p = canvasPos(event, canvas);
      state.pointer = { ...p, inside: true };
      if (state.drag) {
        state.drag.x1 = p.x;
        state.drag.y1 = p.y;
        if (state.drag.body) {
          // Carry the grabbed body with the cursor.
          const b = state.drag.body;
          b.vx = (p.x - b.x) * 12;
          b.vy = (p.y - b.y) * 12;
        }
      }
    });

    canvas.addEventListener("pointerup", (event) => {
      const d = state.drag;
      state.drag = null;
      if (!d) return;
      const dx = d.x1 - d.x0;
      const dy = d.y1 - d.y0;
      const dist = Math.hypot(dx, dy);
      if (d.body) {
        // Fling the grabbed body along the drag vector.
        if (dist > 8) {
          d.body.vx = dx * 6;
          d.body.vy = dy * 6;
          d.body.w = (Math.random() - 0.5) * 4;
        } else {
          d.body.vx = 0;
          d.body.vy = 0;
        }
        return;
      }
      if (dist > 14) {
        // Drag-to-fling: spawn, then throw it.
        const body = spawnAt(d.x0, d.y0);
        if (body) {
          body.vx = dx * 6;
          body.vy = dy * 6;
          body.w = (Math.random() - 0.5) * 5;
        }
      } else {
        spawnAt(d.x0, d.y0);
      }
    });

    canvas.addEventListener("pointerleave", () => {
      state.pointer.inside = false;
    });

    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      const dir = event.deltaY > 0 ? -1 : 1;
      state.size = Math.max(
        SPAWN.minSize,
        Math.min(SPAWN.maxSize, state.size + dir * SPAWN.sizeStep)
      );
    }, { passive: false });

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (key === "r") state.ghostAngle += Math.PI / 8;
      if (key === " ") {
        event.preventDefault();
        hooks.onTogglePause?.();
      }
      if (key === "c") hooks.onClear?.();
      if (key === "g") hooks.onToggleGravity?.();
      const toolKeys = { 1: "box", 2: "ball", 3: "plank", 4: "wheel", 5: "rope", 6: "bomb", 7: "grab" };
      if (toolKeys[event.key]) {
        state.tool = toolKeys[event.key];
        hooks.onToolChange?.(state.tool);
      }
      if (key === "delete" || key === "backspace") {
        const p = state.pointer;
        const b = bodyAt(world, p.x, p.y);
        if (b) removeBody(world, b);
      }
    });
  }

  // Toolbar button wiring (DOM buttons call these).
  function setTool(tool) {
    if (TOOLS.includes(tool)) {
      state.tool = tool;
      hooks.onToolChange?.(tool);
    }
  }
  function setMaterial(material) {
    state.material = material;
  }
  // Ghost preview: what the next click would spawn, for render.js.
  function ghostShape() {
    const { tool, size, ghostAngle } = state;
    if (tool === "box") return { shape: "box", hw: (SPAWN.box * size) / 2, hh: (SPAWN.box * size) / 2, angle: ghostAngle };
    if (tool === "plank") return { shape: "box", hw: (SPAWN.plankW * size) / 2, hh: (SPAWN.plankH * size) / 2, angle: ghostAngle };
    if (tool === "ball") return { shape: "circle", r: SPAWN.ball * size };
    if (tool === "wheel") return { shape: "circle", r: SPAWN.wheel * size };
    return null;
  }
  function preset(name) {
    if (name === "tower") buildTower(world, 430, 7);
    if (name === "bridge") buildBridge(world, 7);
    if (name === "vehicle") buildVehicle(world, 7);
    if (name === "perch") buildPerch(world);
  }

  return { state, attach, setTool, setMaterial, preset, ghostShape };
}
