# New Gen UI: context for AI coding agents

Read this file before changing anything. It holds the decisions made so far with the project owner, Artem.

## Who you work with

- Artem is an architect, not a coder. He delegates all code work. Explain results in plain language, briefly.
- Artem has ADHD. Keep replies short, lead with the answer, use small chunks, and ask at most one question at a time.
- Artem often works by voice in Ukrainian. Code, comments and docs stay in English.
- Never change a value marked "decided" in `src/style.js` or in this file without asking first.

## What the project is

A new kind of working interface where people and AI agents collaborate. A single 3D view shows, in real time:

- the project structure (services, components) and every change people make to it
- people, AI agents and their skills
- tasks with status and progress
- the interactions between all of them (an activity log, shown as pulses along lines)

The main objective is real-time reflection of the structure and of people's actions and statuses.

## New direction: living organism (2026-12-23)

Artem's new main idea: the project is a living organism with a core (heart or brain), organs (components), and processes as the blood stream. Third-party services (addons) are satellites that hold their connection settings. The next step is to compare many small prototypes, so rules marked "decided" below apply to the main interface and do not limit prototypes.

`prototypes/` holds nine experiments of the same project on one 3x3 surface, white on the green theme. Shown by number only, no names and no figurative shapes (Artem, 2026-12-23). Every object is a sphere; lines, rings and circles show connections. Number and scores are written on the floor of each square. The older figurative version is in `prototypes/study-1/`.

- `prototypes/kit.js`: `CONFIG` (all tweakable values), test content, spheres, and the element roles (core, organ, addon, business, user, AI, process)
- `prototypes/structures.js`: one function per form. Only the form changes; the content is the same.
- `prototypes/main.js`: camera, focus, highlight by role, hover
- `prototypes/README.md`: experiment log and rules. Experiments go to the branch `experiments/organism-forms` first, then to `main`.
- `prototypes/assessment/`: seven metrics that score every form against eight project types
- The line pattern on a sphere shows its role (`PATTERN` in `kit.js`): business = horizontal rings, user = vertical rings, AI = filled, organ = crossed circles, core = net. A process runs from the responsible person to the organ it develops.

## Prototype names and scope (2026-12-24)

- The original prototype (root `index.html` + `src/`) is called **Platonic Solids**. "Main interface" in older notes means this prototype. Its address has not changed.
- For now the project covers IT projects only, not every type of business. Artem knows them well and can validate the result himself.
- There are three directions: **Platonic Solids** (root), **Cathedral** (`gothic/`) and the **nine experiments** with simplified structures (`prototypes/`).
- All three show the same project, Tracery (`data/tracery.json`), so solutions can be compared. `gothic/data/` holds an exact copy: always update both.

## One page with a menu (2026-12-27)

Artem got lost between many links, so all prototypes open in one page: `all/index.html`. A hamburger menu in the top bar switches between them (Artem replaced the first version, tabs).

- Each prototype keeps its own folder and code. This page shows it in a frame, so directions stay independent.
- Every prototype page has one redirect line in its `<head>`: opened directly, it goes to this page with the right prototype. Add `?solo` to an address to skip this (for tests).
- Names chosen by Artem (2026-12-27): `gothic/` is "Cathedral prot 1", `gothic/anatomy/` is "Cath construction". All 3x3 grids are in one menu group, "3x3 compositions"; put new grids there.
- New prototype: add it to `TABS` in `all/index.html` and copy the redirect line. Do not add links between prototypes; the menu does that.
- Give Artem one link: https://artemmeush33.github.io/Net-Gen-UI/all/

## Separate direction: Cathedral (2026-12-24)

`gothic/` is an independent visual direction with its own code and rules (`gothic/AGENTS.md`). The rules below do not apply there. Never share code between it and the rest of the repo.

## Core idea: geometry is the language

The relation between elements is shown by geometry alone, with no labels needed. See `docs/geometric-grammar.md` for the full rules. In short:

- **Figures** are the main elements. Every object is a 3D solid. Its type shows its origin.
- **Contact** happens when figures of the same organism touch. The degree of contact shows the strength of the relation:
  - face contact: strongest (part of one whole)
  - edge contact: medium (dependency, reports to)
  - point contact: weakest (same group)
- **Lines** connect figures of different organisms (different origin) as smooth arcs. Line complexity adds meaning: dashed, arrow for direction, double line for two-way.
- **Growth, not layout:** positions are never hardcoded. Each organism grows on a space-filling lattice. Every new figure takes the free slot whose contacts best match its relations in the data (`src/growth.js`). Same data gives the same form.
- The roots are the Flower of Life and close-packed spheres. Artem's Master's thesis was on the expression of geometry in modular systems.

## Figure library (decided)

| Element | Solid | Order (line weight) |
| --- | --- | --- |
| Person | octahedron, size 1 | 1 (tube radius 0.028) |
| AI agent | tetrahedron, on a person's face or in the gap between two people | 2 (tube radius 0.013) |
| AI skill | half-size tetrahedron on an agent's face (4 per face) | 3 (1 px hairline) |
| Backend / data / infrastructure component | truncated octahedron (hexagon face = strongest, square face = call) | 1 |
| Frontend | small cube touching the API gateway with one vertex | 1 |
| Third-party service | cuboctahedron, its own organism | 1 |
| Endpoint of a third-party service | tetrahedron on the cuboctahedron's triangle face | 2 |
| Task | thin card in a stack (one stack per status) | none |

- People and agents use the tetra-octa honeycomb, so a team with agents packs densely. The gap between two edge-touching people has exactly the shape of an agent: a shared agent.
- Agents go on alternating octahedron faces to avoid collisions. With 4 agents, a person becomes a double-size tetrahedron.
- All Platonic solids and their derivatives may be used, including ones that leave gaps. Gaps can carry meaning.
- Choice rule: simple elements get a simple solid by type; technical elements get more complex solids by complexity.

## Visual style (decided)

- Black lines on a light background. Edges only, no face fill.
- Each face is its own frame with rounded corners, inset slightly, so double bars appear where faces meet. This comes from a reference image of a black wire sculpture on white (`docs/references/wire-cells.jpg`).
- Every figure is shrunk 10% around its centre, so figures don't look stuck together.
- The space around: a faint bounding volume split by horizontal planes (the interface layers). Grey dots mark free lattice slots where the structure can grow; black dots mark occupied vertices. Projection lines drop to the floor, with a small square mark.
- Rejected: an organic membrane style (ivory and gold on dark). It was too heavy and less clear.

## Interaction (decided)

- Every figure can be hovered and clicked, with mouse and touch. Invisible hit zones mean you don't have to hit a thin line.
- Hover: orange highlight, an info tag, and related links highlighted.
- Select: the organism spreads apart and the rest dims. Hairline threads keep every shared contact vertex linked: a face gives a bundle, an edge gives 2 threads, a point gives 1.
- Selecting a person lifts their task cards out of the stacks.
- It must run smoothly in the browser, including on a phone.

## Layers

From bottom to top: the service body (with third-party organisms on a ring around it), then tasks, then people with agents and skills. A left panel toggles the layers. The long-term vision is a vertical column of layers that you can rotate and move through.

## Code map

| File | What it does |
| --- | --- |
| `index.html` | Page shell, UI panels, Three.js import map (CDN, three@0.160.0) |
| `src/main.js` | Loads data, grows organisms, stacks layers, builds links, runs the loop and the activity replay |
| `src/style.js` | **All visual parameters.** Change looks here. |
| `src/lattice.js` | Solids, lattices, contact detection (pure math) |
| `src/growth.js` | Growth rules that place figures from relations |
| `src/figures.js` | Turns a solid into rounded-frame tubes and a hit zone |
| `src/links.js` | Arcs (solid, dashed, arrow, double), contact threads, activity pulses |
| `src/tasks.js` | Task card stacks |
| `src/space.js` | Bounding volume, layer planes, lattice dots, projections |
| `src/interaction.js` | Hover, select, spread, dim, tag (`hoverAt` / `clickAt` are reused by gestures) |
| `src/gestures.js` | Hand gesture recognition (MediaPipe, camera). Tuning values in its `CONFIG` |
| `data/tracery.json` | Shared test project data |

## Test data

`data/tracery.json` holds Tracery (since 2026-12-24), a fictional cloud service with a web interface: teams upload data and an AI helper cleans it, answers questions and writes summaries. It has 8 parts, 26 components, 6 third-party services, 12 people in 4 groups, 4 AI agents, 14 tasks and 8 activity events. Relations point forward by id. This file is the source of truth. The experiments take the first task of each part as its process.

The earlier test project is kept but no longer shown: `data/dishly.json` holds Dishly, a fictional food delivery service: 31 components (including 10 third-party endpoints), 16 people in 3 groups, 6 AI agents, 18 tasks with dependencies, and 8 activity events. Relations point forward by id. Agent `skills` are demo values.

Its source of truth was Notion (New Gen UI > Test case: Dishly food delivery). The relation-to-geometry mapping is in `docs/geometric-grammar.md`.

## Interface decisions (2026-12-13)

- Side panel: only the Layers list. Checkbox = hide / show a layer; click the rest of a row = show only that layer. Hovering a row colours that layer's hexagon and all its elements.
- Every UI text in JetBrains Mono. All panels are frosted glass (28%, blur 14px, soft outline); no black bars. The layer hint tooltip is the one black box.
- Layer colours (changed 2026-12-16 to avoid the status colours): people teal `#0f8f8a`, tasks magenta `#c2185b`, service body + third-party blue `#2457c5`. Elements hover in their layer colour; a selected element keeps it.
- The global volume is a hexagonal prism; each layer is a hexagon ring at its floor. Ring hover: white surface 50% at once (0.3 s fade), coloured ring + title after 1.5 s. Click a ring = show only that layer.
- 3D figures have white faces at 60% (90% when hovered or selected).
- Selecting an element: only its direct links stay strong; other links fade.
- Task cards stand on edge in a ring (donut) at half the hexagon radius, right edge to the centre, grouped by status.
- Task cards (2026-12-16): border = same rounded tube frame as a main figure's face (order 1). Surface colour = status: To Do grey, In Progress amber, Review (in test) lavender, Done mint, Blocked light red (`STYLE.task.status`). Hover = magenta border; selected = magenta border + deeper surface.
- View panel bottom right: zoom %, +/- (33 points per click), reset. Default view = 100%.
- "Lattice dots" can be toggled off.
- `view.html` (icon top right): settings page to edit colours and transparency; each choice overwrites the stored defaults: on claude.ai in the artifact database (doc `settings/view`, shared by everyone), elsewhere in the browser (localStorage); see `src/settings-store.js`. Opacity uses one-click 0-100% steps. "copy settings" gives JSON to make them permanent in `style.js`.

- Typography (2026-12-13): base P1 = 16px, ratio 1.2, rounded up. H1 48, H2 40, H3 34, H4 28, H5 24, H6 20; P1 16, P2 14, P3 12, P4 10. CSS tokens `--h1`…`--h6`, `--p1`…`--p4` in `index.html` and `view.html`; use only these for interface text (not the 3D labels).

## Themes (2026-12-16)

- Top right, left of HGR: a square button with no title. Green square = switch to the green theme; white square = back to light. One click.
- Green theme: dark green radial gradient (2026-12-16: original colours, light glow at the top right, dark at the bottom) (from Artem's reference image), all dark colours inverted to light, lighter layer colours, glass faces at 8%. Overrides live in `src/theme.js` (`GREEN`).
- The switch reloads the page with `?theme=green|light` and remembers the choice in this browser. `view.html` stays light, so saved settings are never captured in green values.

## Line weights and cards (2026-12-16)

- Figure edges 20% thinner: order 1 = 0.0224, order 2 = 0.0104 (`STYLE.weight`).
- Task card border: thinner tube (`task.borderWeight` 0.012), half the corner rounding (`task.borderCorner` 0.08), one colour (`STYLE.line`) for every status and state. Hover/select no longer recolour the border; the selected card's surface still deepens.

## Hand gesture recognition (2026-12-16)

- Switch "HGR" top right, left of the view-settings icon. Off by default (not remembered between visits).
- When on: small camera window bottom right, left of the zoom panel (for testing), plus a round gesture cursor.
- Gestures: move hand = cursor (follows the knuckles, so pinching doesn't move it); quick pinch = click (figures, layer rows, buttons); pinch + drag = orbit; hold thumb up = reset view.
- The mouse always wins: any mouse activity pauses gestures for 1.5 s.
- Built from research on hand-tracking UX (Meta, Ultraleap): One Euro smoothing, pinch rewind, few gestures. Prototype first tested in `gesture-lab/` on the `gesture-lab` branch.

## Open issues and next steps

- **Parked, low priority:** in the people organism, threads between agents and people look uneven (some bundles, some single lines), so a shared face does not read as one plane. Artem has an idea for a fix; ask him.
- Review status has no stack of its own yet. It sits in In Progress with an amber mark, and Backlog sits in To Do.
- The growth rule is greedy. Sometimes a "reports to" relation ends up as point contact because all good slots are taken (for example Amir to Daniel). A better rule could backtrack or relax.
- Real-time: Notion doesn't push changes. A small sync layer is needed (polling or webhooks) to make the activity live instead of replayed.
- Line complexity (decided direction): add new line types gradually as the structure develops.
- Performance at scale: merge tubes per organism, use instancing, and show the plain line version from far away (level of detail).

## How to run

No build step. Serve the folder with any static server (ES modules don't load from `file://`):

```
npx serve .
```

Then open the printed address. In Cursor you can also use the Live Server extension.
