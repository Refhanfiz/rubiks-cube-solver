# Rubik's Cube solver — make.fun "Build the best Rubik's Cube solver, 29 November 2026"

A program that solves 10 scrambled 3×3×3 cubes as shortly as it can, in the half-turn metric.

## How it works

Herbert Kociemba's two-phase algorithm, as the competition kit's two-phase 1.0.0 ships it
(`cube.mjs` / `twophase.mjs`, MIT — see `NOTICE`), driven by a new node-budgeted search
(`main.ts`) that finds shorter solutions than the baseline's first answer:

1. **Stage 1** — the first solution of at most 22 moves (the baseline's behaviour). This always
   answers every cube, so no instance is ever left unanswered.
2. **Stage 2** — keep searching for strictly shorter solutions with a fixed node budget
   (10,000,000 nodes per side, per cube), on the cube **and** on its inverse cube. A solution of
   the inverse, inverted back, solves the original in the same number of moves but comes from a
   different search tree, so the two searches often find different lengths and the shorter one wins.

The search counts nodes, never the clock, so the two grading executions are byte-identical.
Local results on the practice set (official scorer): **score 671,393** (baseline: 564,967),
all 10 cubes solved, mean solution length 19.3 moves, ~11 s wall on this machine — well inside
the 60 s budget.

## How to run

```bash
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Reads `/input/<id>/cube.txt` (or `$MAKEFUN_INPUT_DIR`) and writes
`/output/<id>/solution.txt` for `i001`–`i010`. Node 22, standard library only, no network,
deterministic.

## Licence

MIT — see `LICENSE`. The two-phase library is derived from cubejs 1.3.2 (MIT); see `NOTICE`.
