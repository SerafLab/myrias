# Proposal

## Why

The default four-color Corner gradient looks busy behind the «CINEMA» Inscription. A plain left-to-right Linear gradient reads at a glance and still shows that the Mosaic reproduces a smooth color change.

## What Changes

- The default Sketch background becomes a Linear gradient at 90° from red `#c1121f` on the left to blue `#1d3a8a` on the right (both taken from the old palette). The Inscription stays «CINEMA».
- The loading placeholder dots take four colors sampled evenly along the default background, so they work for any background kind.
- Background suggestion tests use their own fixed Corner gradient instead of the default Sketch, so they test the algorithm, not the default.
- The README screenshot shows the new default Mosaic.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sketch`: the Default Sketch requirement names a horizontal red-to-blue Linear gradient.

## Impact

`src/sketch/settings.ts`, `src/ui/LoadingPlaceholder.tsx`, `src/sketch/suggest.test.ts`, `docs/screenshot.jpg`. No data, dependency or build changes.
