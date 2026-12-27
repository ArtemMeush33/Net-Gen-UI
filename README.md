# New Gen UI

Three directions show the same IT project, so they can be compared:

**All prototypes in one page with a menu:** https://artemmeush33.github.io/Net-Gen-UI/all/ (every link below opens it too)

- **Platonic Solids** (this folder): https://artemmeush33.github.io/Net-Gen-UI/
- **Cathedral** (`gothic/`): https://artemmeush33.github.io/Net-Gen-UI/gothic/
- **Nine experiments** (`prototypes/`): https://artemmeush33.github.io/Net-Gen-UI/prototypes/

## Platonic Solids

A 3D view of a project in which people, AI agents, tasks and services grow into one structure from the data. The geometry shows the relations.

**Live:** https://artemmeush33.github.io/Net-Gen-UI/ (GitHub Pages, from `main`)

![preview](docs/preview.png)

## What's inside

- `index.html` + `src/`: the 3D scene (Three.js from a CDN, no build step)
- `view.html`: View settings, edit colours and transparency of every element (saved in the browser, on top of `src/style.js`)
- `src/style.js`: every visual setting in one place
- `data/tracery.json`: the shared test project (parts, components, services, people, agents, tasks)
- `data/dishly.json`: the earlier test project, no longer shown
- `AGENTS.md`: all context and decisions, written for AI coding tools (Claude, Cursor)
- `docs/geometric-grammar.md`: the full geometric rules
- `docs/references/`: the reference images

## Run locally

ES modules don't load from `file://`, so serve the folder:

```
npx serve .
```
