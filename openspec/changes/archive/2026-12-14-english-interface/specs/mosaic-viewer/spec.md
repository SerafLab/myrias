## MODIFIED Requirements

### Requirement: Film tooltip
The system SHALL show a thumbnail of the Poster (Постер), the English title and the year of the film in a Cell (Клетка) when the user hovers over it with a pointer or taps it on a touch screen. The tooltip SHALL disappear when the pointer leaves the Mosaic or the user taps outside the Mosaic.

#### Scenario: Hover on desktop
- **WHEN** the user hovers over a Cell
- **THEN** a tooltip next to the pointer shows that film's Poster thumbnail, English title and year

#### Scenario: Tap on a phone
- **WHEN** the user taps a Cell without dragging
- **THEN** the tooltip for that Cell appears, and a drag does not open a tooltip

### Requirement: Loading state
While the Library (Библиотека) is loading, the system SHALL show a placeholder in place of the Mosaic and a message in English that the Library is loading.

#### Scenario: Slow network
- **WHEN** the static index takes several seconds to load
- **THEN** a Mosaic placeholder and the message «Loading the poster library…» are shown until the first Mosaic appears
