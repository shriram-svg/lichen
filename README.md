# lichen

A slow generative ecosystem. Colonies of near-gray lichen grow across a black
field, fight at their borders, age, and die from the center outward — leaving
permanent husks that shape everything that grows after. Runs remain
interesting over hour-long sessions; nothing persists across reloads.

Zero dependencies: vanilla ES modules, no build step, no package.json.

## Run

```
python -m http.server
```

Open http://localhost:8000

## Controls

- **click** — seed a new colony on any empty cell
- **S** — cycle speed 1x / 10x / 100x
- **C** — clear to a fresh void

## Test

```
pip install pytest
pytest
```

The suite is stdlib-only smoke tests: HTML parses, the module graph resolves,
each module exports its documented interface (text-level — JS is never
executed), and no stub markers ship.

## Architecture

Pure simulation core (`js/sim/` — no DOM, no `Math.random`; all randomness
flows through an injected seeded PRNG) with a thin shell: `js/render/` paints
canvas from state, `js/ui/` maps input to engine calls and updates the HUD,
`js/main.js` wires the layers and owns the frame loop. Data flows one way.
