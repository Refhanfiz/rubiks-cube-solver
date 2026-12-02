// Rubik's Cube solver entry for make.fun's "Build the best Rubik's Cube solver, 29 November 2026".
//
// Herbert Kociemba's two-phase algorithm, as the kit's two-phase 1.0.0 ships it (cube.mjs / twophase.mjs,
// MIT, see NOTICE), driven by a new node-budgeted search that finds shorter solutions than the baseline's
// first answer:
//
//   Stage 1: the first solution of at most 22 moves (the baseline's behaviour). This always answers
//            every cube, so no instance is ever left unanswered.
//   Stage 2: keep searching for strictly shorter solutions, with a fixed node budget, on the cube
//            AND on its inverse cube. A solution of the inverse, inverted back, solves the original
//            in the same number of moves but comes from a different search tree, so the two searches
//            often find different lengths and the shorter one wins.
//
// The search counts nodes, never the clock, and takes no other input, so the two grading executions
// produce byte-identical outputs. Local run on the practice set:
//   mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Stage 1 node cap: a first solution is always found far below this; the unbounded retry is a safety net. */
const STAGE1_NODES = 100_000_000;
/** Stage 2 node budget per side (cube and inverse), per cube. */
const STAGE2_NODES = 10_000_000;
const MAX_LENGTH = 22;

/** The inverse of a cubie cube: inverse permutation, inverse orientations. */
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

/** The inverse of a move sequence: invert each move and reverse the order. */
function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    const f = (m / 3) | 0;
    const p = m % 3;
    out[i] = f * 3 + (p === 1 ? 1 : 2 - p);
  }
  return out;
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = solve(cube, { maxLength: MAX_LENGTH, nodes: STAGE1_NODES, first: true }).moves;
  if (best === null) best = solve(cube, { maxLength: MAX_LENGTH, first: true }).moves;
  if (best !== null && best.length > 1) {
    const r2 = solve(cube, { maxLength: best.length - 1, nodes: STAGE2_NODES, first: false });
    if (r2.moves !== null && r2.moves.length < best.length) best = r2.moves;
    const r3 = solve(invertCube(cube), { maxLength: best.length - 1, nodes: STAGE2_NODES, first: false });
    if (r3.moves !== null) {
      const cand = invertMoves(r3.moves);
      if (cand.length < best.length) best = cand;
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
