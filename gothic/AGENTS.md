# Gothic structure: rules for this folder

Inside `gothic/`, this file replaces the root `AGENTS.md` for geometry, figures and visual style. How to work with Artem (root file, "Who you work with") still applies.

## Keep it separate

- Import nothing from `../src`, `../prototypes` or `../data`, and let nothing outside import from here. Copy what is needed.
- Do not use the Platonic solid figure library here.
- Work on the branch `gothic`, then bring the change to `main`, because only `main` is shown live. Change only files in `gothic/`.

## Test project

- `data/dishly.json` is an exact copy of `../data/dishly.json`, so both prototypes show the same project and can be compared.
- If the test project changes, update both copies together. This is the one exception to changing only files in `gothic/`.

## Decided by Artem (2026-12-24)

- Focus on one IT project for now, not on every type of business, so results are easy to validate and compare.
- This is a separate visual direction. It does not replace the main one.
- The whole rose window is the project core and the main navigation.
- The foundation is at the bottom and holds the base structure and all project settings.
- Other parts grow up and down from the rose. Vertical logic is kept, so the form stays architectural.
- The user looks at the structure from outside and can rotate it.
- People are placed by group (business, users and clients, third parties), not by importance.

## Not decided yet

- People as simplified sculptures: an idea, form not chosen.
- The rose window pattern, and where AI agents and tasks live.
- More open questions and unconfirmed suggestions are on the Notion page linked in `README.md`.
