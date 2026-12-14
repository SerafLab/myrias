# Design

## Context

Interface strings are inline Russian literals in about ten source files (mostly `src/ui/SketchPanel.tsx`); the Cell count uses `Intl.PluralRules('ru')`. The tooltip reads `poster.title.ru`. Tests assert some Russian strings (drawing labels, offer names, default Inscription).

## Goals / Non-Goals

**Goals:** one English interface, consistent with the English glossary names already used in specs (Mosaic, Cell, Poster, Sketch, Inscription, Drawing, Corner gradient, Linear gradient, Library, Tint).

**Non-Goals:** an i18n layer or language switch; removing Russian titles from the Library index; translating GLOSSARY.md, ADRs or specs prose (they stay as they are by project convention).

## Decisions

- **Inline English literals, no i18n library.** There is one language; a message catalog would add indirection with no consumer. Alternative (react-intl / i18next) rejected as unneeded.
- **Cell count via `Intl.PluralRules('en')`** with `one`/`other` forms, keeping the existing structure.
- **Tooltip uses `title.en`.** The index already guarantees a non-empty English title (falls back to the original title), so no data change is needed.
- **Interface wording uses glossary names in sentence case** (e.g. "Corner gradient", "Tint"); the TMDB credit uses TMDB's standard attribution sentence.
- **New README screenshot** of the default «CINEMA» Mosaic at 1440×900 from the built site, replacing `docs/screenshot.jpg`.

## Risks / Trade-offs

- [«CINEMA» is longer than «КИНО», so letters are thinner in Cells] → the auto-fit already scales by the widest line; verify visually at the default width of 80 Cells.
- [Open feature branches still add Russian strings] → whoever integrates them translates their new strings.
