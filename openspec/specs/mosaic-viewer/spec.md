# mosaic-viewer Specification

## Purpose

Позволяет рассматривать Мозаику: издалека видеть Эскиз целиком, приближаться до отдельных Постеров и узнавать, какой фильм в Клетке.

## Requirements

### Requirement: Whole Mosaic on open
The system SHALL show the whole Mosaic (Мозаика) fitted into the viewing area when it is first displayed, after the format or grid width changes, and after the viewing area changes size because the controls were collapsed or expanded.

#### Scenario: Format change refits the view
- **WHEN** the user is zoomed in and switches the format from 16:9 to 1:1
- **THEN** the new Mosaic is shown whole, fitted into the viewing area

#### Scenario: Collapsing the controls enlarges the Mosaic
- **WHEN** the user collapses the controls on a wide screen
- **THEN** the viewing area takes the freed space and the whole Mosaic is fitted into it

### Requirement: Pan and zoom
The system SHALL let the user zoom from the whole Mosaic down to a single Poster (Постер) filling a large part of the viewing area, and pan the Mosaic, with the mouse wheel and dragging on desktop and with pinch and drag gestures on touch screens. Zooming SHALL be centered on the pointer or gesture position.

#### Scenario: Zoom into a corner
- **WHEN** the user scrolls the mouse wheel up over the top-left corner of the Mosaic
- **THEN** the view enlarges around that corner and the Posters there become recognizable

#### Scenario: Pinch on a phone
- **WHEN** the user pinches outward on a touch screen
- **THEN** the view zooms in around the gesture center

#### Scenario: Zoom limits
- **WHEN** the user keeps zooming out or in
- **THEN** the view stops at the whole Mosaic and at a single Poster filling a large part of the viewing area

### Requirement: Posters stay sharp when zoomed in
The system SHALL show the Posters in the visible area with enough detail to recognize the film when the user zooms in, and SHALL keep panning and zooming smooth at the maximum grid width.

#### Scenario: Reading a title close up
- **WHEN** the user zooms in until one Poster fills about a third of the viewing area
- **THEN** that Poster is shown sharp enough to read the title printed on it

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

### Requirement: Posters from the TMDB image CDN
The system SHALL load Poster (Постер) images directly from the TMDB image CDN. The site SHALL NOT host Poster images.

#### Scenario: Poster images come from TMDB
- **WHEN** the Mosaic is shown
- **THEN** every Poster image the page loads comes from the TMDB image CDN

### Requirement: Progressive overview
When a Mosaic is shown, the system SHALL immediately show every Cell in the color of its Poster and then replace the colors with Poster images as they load. Panning and zooming SHALL stay available while images load. A Poster image that fails to load SHALL leave its Cell in the Poster's color.

#### Scenario: First display
- **WHEN** a new Mosaic is shown
- **THEN** the Sketch is visible at once as Cells of Poster colors, and Poster images appear in them over time

#### Scenario: Image fails to load
- **WHEN** the TMDB image CDN does not return a Poster
- **THEN** its Cell stays filled with the Poster's color and the rest of the Mosaic is unaffected

#### Scenario: Settings change during loading
- **WHEN** the user changes the Sketch while Poster images of the previous Mosaic are still loading
- **THEN** only Posters of the new Mosaic appear in it

### Requirement: Loading state
While the Library (Библиотека) is loading, the system SHALL show a placeholder in place of the Mosaic and a message in Russian that the Library is loading.

#### Scenario: Slow network
- **WHEN** the static index takes several seconds to load
- **THEN** a Mosaic placeholder and the message «Загружаем библиотеку постеров…» are shown until the first Mosaic appears
