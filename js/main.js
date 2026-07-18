/**
 * main.js — entry point and orchestrator (the only module that wires layers).
 *
 * Owns the single CELL_SIZE constant and passes it down to grid/renderer so
 * the value never drifts. Creates the grid sized to the window, instantiates
 * engine/renderer/HUD/input, owns the requestAnimationFrame loop, applies the
 * speed multiplier (1/10/100 engine steps per frame), and handles window
 * resize by recreating the grid (fresh void — no persistence).
 *
 * Data flows one way: input mutates core state via the engine API; render
 * reads state; nothing in the sim core imports upward.
 */

import { createRng, randomSeed } from "./sim/rng.js";
import { createGrid } from "./sim/grid.js";
import { createColonies } from "./sim/colony.js";
import { createEngine } from "./sim/engine.js";
import { colonyCount, generation, coveragePercent } from "./sim/stats.js";
import { createRenderer } from "./render/renderer.js";
import { bindInput } from "./ui/input.js";
import { createHud } from "./ui/hud.js";

/** Cell size in px — the single definition, passed down to grid & renderer. */
export const CELL_SIZE = 3;

/** Speed multipliers cycled by the S key. */
export const SPEEDS = [1, 10, 100];

/**
 * Boot the app: build the world, wire the layers, start the rAF loop.
 * Called once on module load.
 *
 * @returns {void}
 */
function boot() {
  const canvas = document.getElementById("field");
  const rng = createRng(randomSeed());
  const renderer = createRenderer(canvas, CELL_SIZE);
  const hud = createHud();

  let grid;
  let colonies;
  let engine;
  let speedIndex = 0;

  // (Re)build the world sized to the window — fresh void, no persistence.
  function buildWorld() {
    const width = Math.max(1, Math.floor(window.innerWidth / CELL_SIZE));
    const height = Math.max(1, Math.floor(window.innerHeight / CELL_SIZE));
    grid = createGrid(width, height);
    colonies = createColonies(rng.fork());
    engine = createEngine(grid, colonies, rng.fork());
    renderer.resize(width, height);
  }

  buildWorld();
  window.addEventListener("resize", buildWorld);

  // Stable facade so input handlers keep working after resize rebuilds the world.
  bindInput(
    canvas,
    {
      seedAt: (x, y) => engine.seedAt(x, y),
      clear: () => engine.clear(),
    },
    {
      cellSize: CELL_SIZE,
      cycleSpeed() {
        speedIndex = (speedIndex + 1) % SPEEDS.length;
        return SPEEDS[speedIndex];
      },
    },
  );

  function frame() {
    for (let i = 0; i < SPEEDS[speedIndex]; i += 1) engine.step();
    renderer.draw(grid, engine);
    hud.updateHud({
      colonies: colonyCount(colonies),
      generation: generation(engine),
      coveragePercent: coveragePercent(grid),
      speed: SPEEDS[speedIndex],
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
