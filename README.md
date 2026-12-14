# Myrias

**Ten thousand films, one picture.**

[![CI](https://github.com/SerafLab/myrias/actions/workflows/ci.yml/badge.svg)](https://github.com/SerafLab/myrias/actions/workflows/ci.yml)
[![Deploy](https://github.com/SerafLab/myrias/actions/workflows/pages.yml/badge.svg)](https://github.com/SerafLab/myrias/actions/workflows/pages.yml)

*Myrias* (Greek μυριάς, "ten thousand") turns a gradient and a line of text into a mosaic of up to 10,000 movie posters: from afar you see the picture, up close every cell is a real film.

**Live demo: https://seraflab.github.io/myrias/** (interface in Russian) · [Русская версия](README.ru.md)

![A mosaic spelling "КИНО" over a four-corner gradient, built from movie posters](docs/screenshot.jpg)

## Features

- **Sketch**: four-corner or linear gradient background with an optional multi-line inscription; the text is auto-fitted to the grid.
- **Color matching**: each cell gets the perceptually closest unused poster (OKLab distance), computed in a Web Worker; the same settings always produce the same mosaic.
- **Viewer**: WebGL pan and zoom (PixiJS). Cells appear instantly as flat colors, then posters stream in at a resolution that follows the zoom level, with an LRU texture cache; hover a poster to see the film.
- **No backend**: the poster library is a static index prebuilt from TMDB; images load straight from the TMDB CDN, so no API key ever reaches the browser.

## Stack

React 19, TypeScript, Vite, PixiJS 8 with pixi-viewport, culori, Zod, Vitest, oxlint. Deployed to GitHub Pages.

## How it's built

- **Spec-driven**: every feature starts as an [OpenSpec](https://github.com/Fission-AI/OpenSpec) change; current behavior lives in [`openspec/specs/`](openspec/specs/), completed changes in [`openspec/changes/archive/`](openspec/changes/archive/).
- **Domain language and decisions**: terms in [GLOSSARY.md](GLOSSARY.md), architecture decisions in [`docs/adr/`](docs/adr/).
- **AI-assisted workflow**: agent roles and routing in [AGENTS.md](AGENTS.md) and [`docs/agents/`](docs/agents/); each change gets a clean-context review plus a cross-model review ([`scripts/cross-review.sh`](scripts/cross-review.sh)) against [REVIEW.md](REVIEW.md).
- **Quality gate**: `npm run check` (lint, type check, unit tests, build) runs in a versioned pre-push hook and in CI; actions are pinned by commit SHA.

## Development

Requires Node.js 24 (see `.nvmrc`).

```bash
npm ci
npm run dev
npm run check
```

The library is the committed TMDB index `public/library/index.json`; builds and checks need no TMDB key. To rebuild it, put a TMDB API Read Access Token in `.env.local` (not committed) as `TMDB_TOKEN=...`, then run and commit the result:

```bash
npm run library:tmdb
```

## License

Code: [MIT](LICENSE). Movie data (see [NOTICE](NOTICE)) and posters come from [TMDB](https://www.themoviedb.org/) and are subject to its terms. This product uses the TMDB API but is not endorsed or certified by TMDB.
