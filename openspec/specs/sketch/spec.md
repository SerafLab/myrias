# sketch Specification

## Purpose

Позволяет пользователю задать Эскиз — фон-градиент и необязательную Надпись, — а также формат и ширину сетки Мозаики, которую затем воспроизводят Постеры.

## Requirements

### Requirement: Corner gradient background
The system SHALL let the user choose a Corner gradient (Угловой градиент) as the Sketch (Эскиз) background and pick one color for each of the four corners. Colors between the corners SHALL blend smoothly in both directions.

#### Scenario: Corners show their colors
- **WHEN** the user sets the top-left corner to red, top-right to blue, bottom-left to yellow and bottom-right to black
- **THEN** the Cells (Клетки) at each corner of the Sketch take the color chosen for that corner, and the Cell at the center takes the average of the four colors

#### Scenario: Edge blends between two corners
- **WHEN** the top-left corner is white and the top-right corner is black
- **THEN** the Cells along the top edge go from white to black with intermediate greys in the middle

### Requirement: Linear gradient background
The system SHALL let the user choose a Linear gradient (Линейный градиент) as the Sketch background, defined by a start color, an end color and an angle from 0° to 359°. The color SHALL change smoothly along the chosen direction and SHALL stay constant across it.

#### Scenario: Horizontal gradient
- **WHEN** the user sets the start color to white, the end color to black and the angle to 90°
- **THEN** the leftmost column of Cells is white, the rightmost column is black, and every Cell within one column has the same color

#### Scenario: Vertical gradient after changing the angle
- **WHEN** the user changes the angle of the same gradient to 180°
- **THEN** the top row of Cells is white, the bottom row is black, and every Cell within one row has the same color

### Requirement: Inscription over the background
The system SHALL let the user add an Inscription (Надпись) over the background: text of one or more lines in a single solid color, set in one of four bold typefaces that support Cyrillic and Latin. An empty text SHALL leave only the background.

#### Scenario: Multi-line inscription
- **WHEN** the user enters «ПРИВЕТ» on the first line and «МИР» on the second line in white over a dark background
- **THEN** both lines are drawn in white, one under the other, each centered horizontally

#### Scenario: Changing the typeface
- **WHEN** the user picks another of the four typefaces
- **THEN** the Inscription is redrawn in that typeface with the same text and color

#### Scenario: Empty inscription
- **WHEN** the user clears the Inscription text
- **THEN** the Sketch consists of the background only

### Requirement: Inscription fits the Mosaic automatically
The system SHALL size the Inscription automatically so that its widest line fills most of the Mosaic (Мозаика) width, while all lines fit inside its height with a margin on every side. The Inscription SHALL be centered vertically and horizontally.

#### Scenario: Short word in a wide format
- **WHEN** the Inscription is «КИНО» in the 16:9 format
- **THEN** the word spans most of the Mosaic width, is centered, and no letter touches or crosses an edge

#### Scenario: Many lines in a wide format
- **WHEN** the Inscription has five short lines in the 16:9 format
- **THEN** the text is scaled down so that all five lines fit inside the Mosaic height with a margin

### Requirement: Mosaic format
The system SHALL offer three Mosaic formats — 16:9, 1:1 and 9:16 — with 16:9 selected by default. The Sketch SHALL be drawn in the proportions of the chosen format and SHALL NOT be stretched to the Cell proportions.

#### Scenario: Switching to a portrait format
- **WHEN** the user switches from 16:9 to 9:16
- **THEN** the Mosaic becomes taller than it is wide and the Inscription letters keep their proportions

### Requirement: Grid width
The system SHALL let the user set the Mosaic width in Cells, from 40 up to a maximum, with 80 as the default. Cells SHALL have a 2:3 width-to-height ratio and the number of rows SHALL follow from the width and the format. The maximum SHALL be 120 Cells, lowered as needed so that the total number of Cells does not exceed the number of Posters (Постеры) in the Library (Библиотека).

#### Scenario: Default grid in 16:9
- **WHEN** the user opens the site with a Library of at least 2 400 Posters and changes nothing
- **THEN** the Mosaic is 80 Cells wide and 30 Cells tall

#### Scenario: Maximum width in 9:16
- **WHEN** the format is 9:16 and the Library has 9 950 Posters
- **THEN** the width control does not go above the largest width whose total Cell count is at most 9 950

#### Scenario: Width above the new maximum after a format change
- **WHEN** the width is 120 in the 1:1 format and the user switches to 9:16
- **THEN** the width is reduced to the 9:16 maximum

### Requirement: Default Sketch
On first opening, the system SHALL show a ready Mosaic built from a default Sketch: a Corner gradient with four distinct colors and the Inscription «КИНО».

#### Scenario: First visit
- **WHEN** the user opens the site for the first time
- **THEN** a Mosaic of the default Sketch is displayed without any input from the user

### Requirement: Russian interface
The system SHALL present all interface text in Russian.

#### Scenario: Controls are labelled in Russian
- **WHEN** the user views the Sketch controls
- **THEN** every label, option and hint is in Russian
