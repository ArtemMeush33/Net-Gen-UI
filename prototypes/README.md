# Experiment log

Every experiment lives on the branch `experiments/organism-forms`. `main` carries a copy, because only `main` is shown on the live site.

| Date | Study | Where | Result |
| --- | --- | --- | --- |
| 2026-12-23 | 1. Nine organism forms: Saturn, Heart, Body, Cell, Tree, Brain, Helix, Crystal, Gyroscope | `prototypes/study-1/` | Too figurative. Replaced by study 3 |
| 2026-12-23 | 2. Scores: nine forms x eight project types, seven metrics | `prototypes/assessment/` | Tree is first for 7 types, Brain for the flat one |
| 2026-12-23 | 3. Nine experiments, generalised: every object is a sphere, connections are lines and rings. Number and scores are written on the floor | `prototypes/` | Waiting for Artem to choose |
| 2026-12-24 | 4. The same nine forms with the shared project Tracery: 8 organs, 6 addons, 8 processes (before: 6, 3, 6) | `prototypes/` | Scores are unchanged: they come from study 2, not from this project |

Experiment numbers match study 1 and the form names in the code: 1 Saturn, 2 Heart, 3 Body, 4 Cell, 5 Tree, 6 Brain, 7 Helix, 8 Crystal, 9 Gyroscope. The interface shows numbers only.

## Rules

- Add a row for every new study. Never overwrite an old study; put a new one in its own folder.
- Commit to the branch first, then bring it to `main` so it can be seen live.

## Scores (study 2)

- `projects.js`: the eight project types, their structures, and how much each metric matters (`needs`)
- `layouts.js`: how each form arranges any project (positions and lines only)
- `metrics.js`: the seven metrics and their formulas
- `node prototypes/assessment/run.mjs` recalculates `results.json`

Limits: layouts are simplified, the `needs` weights are a judgement, and memorability is not measured.
