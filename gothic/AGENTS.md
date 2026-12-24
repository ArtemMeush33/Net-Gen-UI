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

## Not decided yet

- People as simplified sculptures: an idea, form not chosen.
- First version, not confirmed yet: the rose above the input windows in the front; two rings in the rose; one colour per part; filters as pointed panes between the columns; the person at the check as a small figure; light that becomes more ordered and coloured after each filter; the way back under the beams; third-party services along both sides.
- How the columns work as navigation. For now they are only drawn.
- What the output looks like. For now the light leaves at the back.
- Only the first pipeline in the data is drawn.
- Where people, AI agents and tasks live. The data is ready, but they are not drawn.
- More open questions and unconfirmed suggestions are on the Notion page linked in `README.md`.
