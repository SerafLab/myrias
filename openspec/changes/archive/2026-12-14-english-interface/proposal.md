# Proposal

## Why

The project is now Myrias with an English README and repository; the site itself is the last Russian-only part. Switching its interface to English makes the demo readable for an international audience. There is one language, so no language switch.

## What Changes

- **BREAKING** All interface text — Sketch controls, hints, background offers, error and loading messages, the TMDB credit, the page language — becomes English instead of Russian.
- The default Inscription becomes «CINEMA» instead of «КИНО».
- The film tooltip shows the English title instead of the Russian one.
- The README drops "(interface in Russian)" and gets a new screenshot of the default «CINEMA» Mosaic.

Not changing: the Library index keeps both titles; Inscription typefaces keep their Cyrillic subsets, so users can still type any text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sketch`: the Russian interface requirement becomes an English one; the default Inscription and the auto-fit scenario use «CINEMA».
- `mosaic-viewer`: the tooltip shows the English title; the loading message is English.
- `poster-library`: the "Library could not be loaded" message is English.

## Impact

UI strings in `src/App.tsx`, `src/ui/*`, `src/viewer/MosaicView.tsx`, `src/viewer/scene.ts` (tooltip title), `src/sketch/{settings,drawings,suggest}.ts` and their tests; `index.html`; `README.md`, `docs/screenshot.jpg`. No data, dependency or build changes.
