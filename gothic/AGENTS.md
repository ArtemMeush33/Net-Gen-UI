# Cathedral: rules for this folder

Inside `gothic/`, this file replaces the root `AGENTS.md` for geometry, figures and visual style. How to work with Artem (root file, "Who you work with") still applies.

## Keep it separate

- Import nothing from `../src`, `../prototypes` or `../data`, and let nothing outside import from here. Copy what is needed.
- Do not use the Platonic solid figure library here.
- Work on the branch `gothic`, then bring the change to `main`, because only `main` is shown live. Change only files in `gothic/`.

## Test project

- `data/tracery.json` is an exact copy of `../data/tracery.json`, so all three directions show the same project.
- If the test project changes, update both copies together. This is the one exception to changing only files in `gothic/`.

## Decided by Artem (2026-12-24)

- Focus on one IT project for now, not on every type of business, so results are easy to validate and compare.
- This is a separate visual direction. It does not replace the main one.
- The rose window is a quick overview: what the project consists of. It does not show processes.
- Columns are the skeleton and the navigation. The value is the light (data); the structure serves it.
- No walls: thin white, half-transparent lines on a dark background. The inside is always visible, also from close to the front.
- The building stands around a vertical axis. The user turns it around that axis; up and down the camera follows the same ellipse as in Platonic Solids.
- Windows are data inputs, one per source. The data decides their number and form.
- Processes are filters: parallel planes one behind another. Light goes straight from input to output and changes after each one.
- An AI process has several steps, a check that can send data back, and a person in the loop.
- The rose shows the technical project. Each window is one part: frontend, backend, database and so on.
- Third-party services are the outer supports (flying buttresses), not a ring of the rose.
- The foundation is at the bottom and holds the base structure and all project settings.
- Other parts grow up and down from the rose. Vertical logic is kept, so the form stays architectural.
- The user looks at the structure from outside and can rotate it.
- People are placed by group (business, users and clients, third parties), not by importance.

## Decided by Artem (2026-12-27)

- No colours in the main scene: only white lines, white glass and white light on the dark background.
- Simple rose window. First version: one ring, one window per part. Components are not drawn; the info panel lists them.
- Elements of one group stay together and are not spread across the construction.

### Construction (replaces the older placement rules above)

- Round end (choir, apse, ambulatory, chapels) = the project itself. One chapel = one part. The core stands in the middle.
- Supports = third-party services. They start at the sides of the ambulatory, only around the round end. Each leans on the chapel of the part it supports. This replaces "one side only".
- Rose window at the opposite end, where the entrance is. The entrance = Overview: a guided walk that shows new users the structure and the essentials.
- Processing stays on the floor of the nave. People stand one level above it, on the gallery (triforium): business and customers along the nave, the dev team around the ambulatory.
- Columns no longer mean project parts; chapels do.

### Versions

- The page has a menu with all versions. The latest is always selected first. Earlier ones are only to look at: never add a way to roll back.
- After a change that Artem should be able to compare: `sh gothic/versions/save.sh <number> <commit>` for the version that was live before, then add a line for the new one in `versions/menu.js`. Never edit the frozen copies.

## Decided by Artem (2026-12-30)

- Next step: interpret the cathedral and make it more abstract.
- No roof, no vault, nothing that closes the top. The columns go up and fade out, so the building feels taller and infinite.

## Not decided yet

- People as simplified sculptures: an idea, form not chosen.
- First version, not confirmed yet: the rose above the input windows in the front; filters as pointed panes between the columns; the person at the check as a small figure; business on the N side and customers on the S side; contractors counted in the dev team; each team member in front of a part they work on; the order of the chapels; the ring as the form of the core; the door below the windows; light that becomes more ordered after each filter; the way back under the beams.
- What the output looks like. For now the light ends at the core.
- Only the first pipeline in the data is drawn.
- Where AI agents and tasks live. The data is ready, but they are not drawn.
- More open questions and unconfirmed suggestions are on the Notion page linked in `README.md`.

## Study: nine compositions (2026-12-26)

`compositions/` holds nine arrangements of the same elements on a 3x3 grid. Artem chooses the construction first; details come later.

- Decided by Artem: elements stay very simple, one-line outlines, no details yet. One column = one project part. Clicking a column moves the camera to it and dims the rest.
- Every composition has 8 columns, 3 windows and 1 rose. Filters, light, supports and people are left out on purpose.
- Numbers only on the grid. In the code: 1 nave, 2 crown, 3 plan, 4 apse, 5 cross, 6 spire, 7 spiral, 8 fan, 9 tower.
- Not confirmed: a selected part gets its Cathedral colour, and a thread joins the column to its window in the rose.
- `kit.js`: `CONFIG` and the elements. `compositions.js`: one function per arrangement. `main.js`: grid, camera, hover and click.
- Result (Artem, 2026-12-26): continue with 1. The inputs are in one surface, so the processing can be laid out in one line.
- 4 may work: the rose is upright and looks like a real window. Problem: inputs placed radially make linear processes overlap.
- 5 may work, but the number of windows is limited and the processes overlap too. 2, 3, 6, 7, 8 and 9 do not work for him.

## Study: nine linear variants of composition 1 (2026-12-26)

`compositions/nave/` uses the same kit and page code (`data-study` on `<body>` chooses the study).

- Decided by Artem: all inputs in one front surface. Processing modules stand one after another in one line. Modules can merge or overlap, but the process stays linear.
- Learned from study 1: keep the rose upright. No radial inputs.
- Variants: 1.1 base, 1.2 parallel lanes that merge, 1.3 funnel, 1.4 overlapping modules, 1.5 open side, 1.6 wide front with free places, 1.7 rose at the end, 1.8 round end (from 4), 1.9 side arms (from 5).
- Not confirmed: modules as faint glass panes, 1.9 sending data back through a side arm, free windows in 1.6.
- Waiting for Artem to choose.

## Shared names of the parts (2026-12-27)

`anatomy/` is a typical Gothic cathedral with numbered parts, in English and Ukrainian. Artem uses the names and numbers to say what goes where.

- `anatomy/parts.js` is the vocabulary. The number is the position in the list: never reorder, add new parts at the end.
- Each part has `state` (decided, idea, free) and `ours` (what New Gen UI places there). When Artem decides something, update it here.
- `anatomy/model.js`: geometry. `anatomy/main.js`: labels, views, selection.

### Detail levels (Artem, 2026-12-27)

A switch in the model shows three levels. A part has the same number in all of them.

- **Basic** (`simple.js`): only horizontal surfaces, one above another. Level -1 crypt, 0 foundation, 1 floor with its spaces, 2 triforium gallery, 3 clerestory, 4 vault.
- **Medium** (`simple.js`): parts we are likely to use: rows of columns, windows, main hall (nave), side rooms, main front, rose, gallery, supports, foundation. No roof, towers or small details. Artem named the columns, windows, main hall and side rooms; Claude added the rest because they are decided or an idea already.
- **Advanced** (`model.js`): the full building, 22 elements.
- When a part is decided, make sure it is in Medium.

### Merged elements (Artem, 2026-12-27)

Small parts that act as one thing are one element, in all detail levels (`MERGED` in `parts.js`). Numbers did not change, so there are gaps. If Artem uses an old number, he means the element it belongs to.

- 27 Flying buttress = 27 + 28 buttress + 29 pinnacle. Asked for by Artem.
- Chosen by Claude after his "groups of elements", not confirmed: 1 Main front (+ 2 portal, 4 tower), 6 Roof (+ 7 spire), 12 Choir (+ 16 altar), 21 Clerestory (+ 23 tracery), 25 Vault (+ 24 rib, 26 keystone).
- Kept apart, because they already have their own meaning: 3 rose, 5 gable, 18 column, 22 window.

### What goes where (Artem's ideas, 2026-12-27)

- 5 Gable = title or logo of the project (idea).
- 27 Flying buttress with its buttress = third-party services (confirmed again).

### Sides of the building (2026-12-27)

Artem refers to sides by compass direction. The altar traditionally points east: **W** = main front (+z), **E** = apse and altar (-z), **S** = +x, **N** = -x. When you walk in through the front, north is on the left and south on the right.
