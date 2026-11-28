# mosaic-assembly Specification

## Purpose

Определяет, как Мозаика воспроизводит Эскиз: каждой Клетке подбирается Постер ближайшего цвета, каждый Постер используется не больше одного раза, а Подкраска приближает Постер к цвету Клетки.

## Requirements

### Requirement: Cell color from the Sketch
The system SHALL give every Cell (Клетка) a target color equal to the average color of the Sketch (Эскиз) over the area that the Cell covers.

#### Scenario: Cell on a letter edge
- **WHEN** a Cell covers half of a white letter and half of a black background
- **THEN** its target color is a middle grey

### Requirement: Posters matched by color
The system SHALL fill every Cell with a Poster (Постер) whose color is perceptually close to the Cell's target color, preferring the closest Poster not yet used.

#### Scenario: Exact match is available
- **WHEN** the Library (Библиотека) contains an unused Poster whose color equals a Cell's target color
- **THEN** that Cell receives a Poster with that color or one equally close

#### Scenario: Gradient reads from afar
- **WHEN** the Sketch is a Linear gradient from white to black over the default grid
- **THEN** the Poster colors in the Mosaic (Мозаика) go from light to dark along the gradient direction

### Requirement: No Repeats
A Mosaic SHALL contain no Repeats (Повторы): every Poster SHALL appear in at most one Cell.

#### Scenario: Maximum grid uses distinct Posters
- **WHEN** the Mosaic is assembled at the maximum grid width for the chosen format
- **THEN** all Cells hold different Posters

#### Scenario: Large uniform area
- **WHEN** the Sketch is a single solid color that only a few Posters match closely
- **THEN** those Posters are each used once and the remaining Cells receive the next-closest unused Posters

### Requirement: Deterministic assembly
The same Sketch, format, grid width and Library SHALL always produce the same Mosaic, with the same Poster in every Cell.

#### Scenario: Reload with the same settings
- **WHEN** the user reloads the page and sets the same Sketch, format and width again
- **THEN** every Cell holds the same Poster as before

### Requirement: Tint
The system SHALL let the user set the Tint (Подкраска) from 0% to 50%, with 15% as the default. The Tint SHALL blend each Poster toward its Cell's target color by the chosen share. At 0% Posters SHALL be shown unchanged. Changing the Tint SHALL NOT change which Poster is in which Cell.

#### Scenario: Tint off
- **WHEN** the user sets the Tint to 0%
- **THEN** every Poster is shown in its original colors

#### Scenario: Tint does not reshuffle Posters
- **WHEN** the user changes the Tint from 15% to 40%
- **THEN** each Cell keeps the same Poster and only its coloring changes

### Requirement: Mosaic updates after changes
After the user changes any Sketch, format, width or Tint setting, the system SHALL show the updated Mosaic within one second of the last change, including at the maximum grid width. The controls SHALL remain usable while the user is changing them.

#### Scenario: Typing an Inscription
- **WHEN** the user types a word into the Inscription (Надпись) field
- **THEN** the controls respond to every keystroke and the Mosaic shows the full word within one second after the last keystroke
