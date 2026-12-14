# Design

## Context

`DEFAULT_SETTINGS` holds a Corner gradient. Two places depend on its kind: the loading placeholder reads `colors` (four dots, animated in CSS with `nth-child(1..4)`), and `suggest.test.ts` measures Drawing visibility on the default background.

## Decisions

- **Red → blue at 90°.** Measured visibility (threshold 0.25): white shape 0.62 (0.54 before), movie camera 0.14. Both colors are moderately dark and saturated, which the Library covers well; brighter colors would need more Tint. Orange → blue was weaker for the white Inscription (0.50).
- **Loading dots via `backgroundCellColors(background, 4, 1, ratio)`.** Reuses the function that colors Cells, works for both kinds and keeps the four-dot CSS animation.
- **Suggestion tests get a fixture background** (the old Corner gradient). On the new default the clapper board reaches 0.27 and would no longer count as hidden; that is a property of the default, not of the algorithm. The spec scenarios about the default background (camera blends in, white heart is visible) still hold on the new default.
