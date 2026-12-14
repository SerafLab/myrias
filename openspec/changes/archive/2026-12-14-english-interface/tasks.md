# Tasks

## 1. Sketch defaults and data labels

- [x] 1.1 Change the default Inscription in `src/sketch/settings.ts` to «CINEMA» and update `settings.test.ts`; verify `npx vitest --run src/sketch/settings.test.ts` passes
- [x] 1.2 Translate Drawing labels in `src/sketch/drawings.ts` (Heart, Plus, Star, Circle, Play, Lightning, Movie camera, Ticket, Popcorn, Clapper board, Film projector, Rainbow) and make `drawings.test.ts` assert English labels; verify the test passes
- [x] 1.3 Translate background offer names in `src/sketch/suggest.ts` (Dark, Black, Light, White, Contrast, Warm, Cool) and update `suggest.test.ts`; verify the test passes

## 2. Interface text

- [x] 2.1 Translate every label, option, hint and aria-label in `src/ui/SketchPanel.tsx`, including the Cell count with `Intl.PluralRules('en')` («1 cell», «80 cells») and the font preview «Aa»; verify no Cyrillic remains in the file
- [x] 2.2 Translate `src/App.tsx` (Library error card, retry button, settings button), `src/ui/LoadingPlaceholder.tsx` («Loading the poster library…»), `src/ui/TmdbCredit.tsx` (TMDB standard attribution) and `src/viewer/MosaicView.tsx` error cards; verify no Cyrillic remains in these files
- [x] 2.3 Show `title.en` in the tooltip (`src/viewer/scene.ts`); verify by hovering a Cell in the dev server
- [x] 2.4 Set `<html lang="en">` and the title «Myrias — ten thousand films, one picture» in `index.html`

## 3. Documentation

- [x] 3.1 Remove "(interface in Russian)" from `README.md`, replace `docs/screenshot.jpg` with a 1440×900 screenshot of the default «CINEMA» Mosaic, and update its alt text; verify the image shows «CINEMA»

## 4. Integration check

- [x] 4.1 `npm run check` passes and `grep -rE '[А-Яа-яЁё]' src index.html` finds only test fixtures for Russian titles in `src/library/schema.test.ts`
- [x] 4.2 View the site at desktop (1440×900) and mobile (375×812) widths: the panel, background offers (Drawing mode), tooltip and default Mosaic are in English and nothing overflows
