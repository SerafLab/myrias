## ADDED Requirements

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
- **THEN** no offers are shown until the user presses «Подобрать фон под рисунок»

#### Scenario: Dismissed offers
- **WHEN** the user dismisses the offers for an emoji
- **THEN** they do not reappear until the user picks another Drawing or opens them on demand
