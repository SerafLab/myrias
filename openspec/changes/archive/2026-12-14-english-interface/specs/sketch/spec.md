## MODIFIED Requirements

### Requirement: Inscription fits the Mosaic automatically
The system SHALL size the Inscription automatically so that its widest line fills most of the Mosaic (Мозаика) width, while all lines fit inside its height with a margin on every side. The Inscription SHALL be centered vertically and horizontally.

#### Scenario: Short word in a wide format
- **WHEN** the Inscription is «CINEMA» in the 16:9 format
- **THEN** the word spans most of the Mosaic width, is centered, and no letter touches or crosses an edge

#### Scenario: Many lines in a wide format
- **WHEN** the Inscription has five short lines in the 16:9 format
- **THEN** the text is scaled down so that all five lines fit inside the Mosaic height with a margin

### Requirement: Default Sketch
On first opening, the system SHALL show a ready Mosaic built from a default Sketch: a Corner gradient with four distinct colors and the Inscription «CINEMA».

#### Scenario: First visit
- **WHEN** the user opens the site for the first time
- **THEN** a Mosaic of the default Sketch is displayed without any input from the user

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

## ADDED Requirements

### Requirement: English interface
The system SHALL present all interface text in English and declare English as the page language. The system SHALL NOT offer a language switch.

#### Scenario: Controls are labelled in English
- **WHEN** the user views the Sketch controls
- **THEN** every label, option, hint and accessible name is in English

#### Scenario: Cell count wording
- **WHEN** the Mosaic width is 1 or 80 Cells
- **THEN** the width reads «1 cell» or «80 cells» respectively

## REMOVED Requirements

### Requirement: Russian interface
**Reason**: The interface is now English only.
**Migration**: See "English interface".
