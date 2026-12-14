## MODIFIED Requirements

### Requirement: Whole Mosaic on open
The system SHALL show the whole Mosaic (Мозаика) fitted into the viewing area when it is first displayed, after the format or grid width changes, and after the viewing area changes size because the controls were collapsed or expanded.

#### Scenario: Format change refits the view
- **WHEN** the user is zoomed in and switches the format from 16:9 to 1:1
- **THEN** the new Mosaic is shown whole, fitted into the viewing area

#### Scenario: Collapsing the controls enlarges the Mosaic
- **WHEN** the user collapses the controls on a wide screen
- **THEN** the viewing area takes the freed space and the whole Mosaic is fitted into it

### Requirement: Film tooltip
The system SHALL show a thumbnail of the Poster (Постер), the Russian title and the year of the film in a Cell (Клетка) when the user hovers over it with a pointer or taps it on a touch screen. The tooltip SHALL disappear when the pointer leaves the Mosaic or the user taps outside the Mosaic.

#### Scenario: Hover on desktop
- **WHEN** the user hovers over a Cell
- **THEN** a tooltip next to the pointer shows that film's Poster thumbnail, Russian title and year

#### Scenario: Tap on a phone
- **WHEN** the user taps a Cell without dragging
- **THEN** the tooltip for that Cell appears, and a drag does not open a tooltip

### Requirement: Layout on wide and narrow screens
On wide screens the system SHALL show the Sketch controls in a panel beside the Mosaic that the user can collapse to the side and open again. On screens up to 720 px wide the system SHALL show the Mosaic at the top and the controls in a sheet at the bottom that the user can collapse to its header and expand again. The page SHALL NOT scroll horizontally.

#### Scenario: Phone width
- **WHEN** the site is opened on a 375 px wide screen
- **THEN** the Mosaic is shown above the controls sheet, both fit the screen width and the page does not scroll horizontally

#### Scenario: Collapse the panel on desktop
- **WHEN** the user presses the collapse button of the controls panel on a wide screen
- **THEN** the panel slides away to the side, a button to open it stays visible, and pressing that button shows the panel with the same settings

#### Scenario: Collapse the sheet on a phone
- **WHEN** the user taps the header of the controls sheet on a 375 px wide screen
- **THEN** the sheet collapses to its header, the Mosaic stays visible, and tapping the header again expands the sheet

## ADDED Requirements

### Requirement: Loading state
While the Library (Библиотека) is loading, the system SHALL show a placeholder in place of the Mosaic and a message in Russian that the Library is loading.

#### Scenario: Slow network
- **WHEN** the static index takes several seconds to load
- **THEN** a Mosaic placeholder and the message «Загружаем библиотеку постеров…» are shown until the first Mosaic appears
