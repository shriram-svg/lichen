/**
 * rng.js — seeded PRNG (pure, sim core).
 *
 * All randomness in the simulation flows through an rng created here and
 * injected into the engine. The engine never calls Math.random, which makes
 * runs reproducible from a seed. randomSeed() is the single sanctioned
 * nondeterminism point, called only by main.js by default.
 */

/**
 * Create a deterministic PRNG (mulberry32) from an integer seed.
 *
 * @param {number} seed - 32-bit integer seed.
 * @returns {{
 *   next: () => number,             // uniform float in [0, 1)
 *   nextInt: (n: number) => number, // uniform integer in [0, n)
 *   fork: () => object,             // derived, independent rng (same shape)
 * }}
 */
export function createRng(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const nextInt = (n) => Math.floor(next() * n);
  const fork = () => createRng(Math.floor(next() * 4294967296));
  return { next, nextInt, fork };
}

/**
 * Produce a fresh nondeterministic seed (may use Math.random / time).
 * The only sanctioned source of nondeterminism in the codebase.
 *
 * @returns {number} 32-bit integer seed.
 */
export function randomSeed() {
  return (Math.random() * 4294967296) >>> 0;
}
