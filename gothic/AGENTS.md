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
- The whole rose window is the project core and the main navigation.
- The rose shows the technical project. Each window is one part: frontend, backend, database and so on.
- Third-party services are the outer supports (flying buttresses), not a ring of the rose.
- The foundation is at the bottom and holds the base structure and all project settings.
- Other parts grow up and down from the rose. Vertical logic is kept, so the form stays architectural.
- The user looks at the structure from outside and can rotate it.
- People are placed by group (business, users and clients, third parties), not by importance.

## Not decided yet

- People as simplified sculptures: an idea, form not chosen.
- First version, not confirmed yet: two rings (parts inside, their components outside), one colour per part, the coloured light on the foundation, and arcs in front of the window that show how components are connected.
- Where people, AI agents and tasks live. The data is ready, but they are not drawn.
- More open questions and unconfirmed suggestions are on the Notion page linked in `README.md`.
