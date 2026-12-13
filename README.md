# New Gen UI: 3D structure experiment

A 3D view of a project in which people, AI agents, tasks and services grow into one structure from the data. The geometry shows the relations.

**Live:** https://artemmeush33.github.io/Net-Gen-UI/ (GitHub Pages, from `main`)

![preview](docs/preview.png)

## What's inside

- `index.html` + `src/`: the 3D scene (Three.js from a CDN, no build step)
- `view.html`: the View spec, every element with its colour, transparency, hover and click behaviour (read live from `src/style.js`)
- `src/style.js`: every visual setting in one place
- `data/dishly.json`: the test project (people, agents, tasks, services)
- `AGENTS.md`: all context and decisions, written for AI coding tools (Claude, Cursor)
- `docs/geometric-grammar.md`: the full geometric rules
- `docs/references/`: the reference images

## Run locally

ES modules don't load from `file://`, so serve the folder:

```
npx serve .
```
