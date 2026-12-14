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
- **WHEN** the Inscription is «CINEMA» in the 16:9 format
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
On first opening, the system SHALL show a ready Mosaic built from a default Sketch: a horizontal Linear gradient (Линейный градиент) from red on the left to blue on the right, and the Inscription «CINEMA».

#### Scenario: First visit
- **WHEN** the user opens the site for the first time
- **THEN** a Mosaic of the default Sketch is displayed without any input from the user

#### Scenario: Default gradient runs left to right
- **WHEN** the user opens the site for the first time
- **THEN** the leftmost column of Cells is red, the rightmost column is blue, and every Cell within one column has the same background color

### Requirement: Drawing over the background
The system SHALL let the user put either the Inscription (Надпись) or a Drawing (Рисунок) over the background, not both. The Drawing SHALL be chosen from a fixed set: six shapes — heart, plus, star, circle, play and lightning — drawn in one solid color chosen by the user, and six film-themed emoji — movie camera, ticket, popcorn, clapper board, film projector and rainbow — drawn in their own colors. An emoji SHALL look the same on every device. Switching between the Inscription and the Drawing SHALL keep the text, typeface and color of the Inscription.

#### Scenario: Heart instead of a word
- **WHEN** the user switches from the Inscription to the Drawing and picks the white heart over the default background
- **THEN** the Mosaic (Мозаика) shows a white heart and no Inscription

#### Scenario: Emoji keeps its colors
- **WHEN** the user picks the popcorn emoji
- **THEN** the Cells (Клетки) covered by it take the emoji's own colors and the shape color control is not offered

#### Scenario: Inscription is kept
- **WHEN** the user types «ПРИВЕТ», switches to the Drawing and back to the Inscription
- **THEN** the Inscription is «ПРИВЕТ» in the same typeface and color

#### Scenario: Emoji does not depend on the device
- **WHEN** the clapper board emoji is chosen on a device with no emoji font or a different system emoji set
- **THEN** the Drawing looks the same, because the emoji is a picture bundled with the site rather than a system glyph

### Requirement: Drawing fits the Mosaic automatically
The system SHALL size the Drawing by its visible outline so that it fills most of the Mosaic width or height, whichever limits it first, with a margin on every side, and SHALL center the visible outline vertically and horizontally.

#### Scenario: Emoji is centered
- **WHEN** the Drawing is the ticket emoji in the 16:9 format
- **THEN** the empty margins above and below the ticket differ by at most one Cell row

#### Scenario: Portrait format
- **WHEN** the user switches the format to 9:16 with the heart Drawing
- **THEN** the heart keeps its proportions, fits inside the Mosaic width with a margin and is centered

### Requirement: Background suggestions for the Drawing
When the Drawing is hard to see against the background beneath it, the system SHALL offer three backgrounds in which the Drawing stands out — the best dark, light and contrasting one, each measured with the Drawing on it; where the Drawing cannot stand out on any background of one of these kinds, the next most visible background takes its place — next to the Drawing choice, without the user asking. Each offer SHALL be previewed with the Drawing on it, and the one in which the Drawing stands out most SHALL be marked. Choosing an offer SHALL replace the background with that Corner gradient (Угловой градиент). The user SHALL be able to dismiss the offers and to open them on demand when the Drawing is visible.

#### Scenario: Emoji blends into the default background
- **WHEN** the user picks the movie camera emoji over the default background
- **THEN** three background offers appear with the camera on each, and one of them is marked as the best

#### Scenario: Applying an offer
- **WHEN** the user chooses the marked offer
- **THEN** the background becomes that Corner gradient, the Mosaic is reassembled, and the offers are replaced by a button to open them again

#### Scenario: Visible Drawing
- **WHEN** the Drawing is the white heart over the default background
- **THEN** no offers are shown until the user presses «Match a background to the drawing»

#### Scenario: Dismissed offers
- **WHEN** the user dismisses the offers for an emoji
- **THEN** they do not reappear until the user picks another Drawing or opens them on demand

### Requirement: English interface
The system SHALL present all interface text in English and declare English as the page language. The system SHALL NOT offer a language switch.

#### Scenario: Controls are labelled in English
- **WHEN** the user views the Sketch controls
- **THEN** every label, option, hint and accessible name is in English

#### Scenario: Cell count wording
- **WHEN** the Mosaic width is 1 or 80 Cells
- **THEN** the width reads «1 cell» or «80 cells» respectively
