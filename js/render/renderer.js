/**
 * renderer.js — canvas painting from grid state (render layer, DOM-touching).
 *
 * Sizes the canvas and draws each cell as a cellSize×cellSize square
 * (ImageData or batched fillRect), coloring by state/colony via palette.js.
 * Reads sim state only — never mutates the sim. One of the only files
 * (with hud.js / input.js / main.js) allowed to touch the DOM.
 */

import { cellColor } from "./palette.js";
import { EMPTY } from "../sim/grid.js";

/**
 * Create a renderer bound to a canvas.
 *
 * @param {HTMLCanvasElement} canvas - the #field canvas.
 * @param {number} cellSize - cell size in px, owned by main.js (CELL_SIZE).
 * @returns {{
 *   resize: (gridWidth: number, gridHeight: number) => void, // size canvas to grid
 *   draw: (grid: object, engine: object) => void, // full repaint from state
 * }}
 */
export function createRenderer(canvas, cellSize) {
  const ctx = canvas.getContext("2d");

  return {
    resize(gridWidth, gridHeight) {
      canvas.width = gridWidth * cellSize;
      canvas.height = gridHeight * cellSize;
    },
    draw(grid, engine) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Batch cells by color so fillStyle changes once per color, not per cell.
      const batches = new Map(); // css color -> flat [x0, y0, x1, y1, ...]
      grid.forEachCell((x, y, state, colony) => {
        if (state === EMPTY) return;
        const color = cellColor(state, colony);
        let cells = batches.get(color);
        if (!cells) {
          cells = [];
          batches.set(color, cells);
        }
        cells.push(x, y);
      });
      for (const [color, cells] of batches) {
        ctx.fillStyle = color;
        for (let i = 0; i < cells.length; i += 2) {
          ctx.fillRect(cells[i] * cellSize, cells[i + 1] * cellSize, cellSize, cellSize);
        }
      }
    },
  };
}
