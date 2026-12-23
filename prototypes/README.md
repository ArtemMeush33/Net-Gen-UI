# Experiment log

Every experiment lives on the branch `experiments/organism-forms`. `main` carries a copy, because only `main` is shown on the live site.

| Date | Study | Where | Result |
| --- | --- | --- | --- |
| 2026-12-23 | 1. Nine organism forms: Saturn, Heart, Body, Cell, Tree, Brain, Helix, Crystal, Gyroscope | `prototypes/` | Waiting for Artem to choose |
| 2026-12-23 | 2. Scores: nine forms x eight project types, seven metrics | `prototypes/assessment/` | Tree is first for 7 types, Brain for the flat one |

## Rules

- Add a row for every new study. Never overwrite an old study; put a new one in its own folder.
- Commit to the branch first, then bring it to `main` so it can be seen live.

## Scores (study 2)

- `projects.js`: the eight project types, their structures, and how much each metric matters (`needs`)
- `layouts.js`: how each form arranges any project (positions and lines only)
- `metrics.js`: the seven metrics and their formulas
- `node prototypes/assessment/run.mjs` recalculates `results.json`

Limits: layouts are simplified, the `needs` weights are a judgement, and memorability is not measured.
