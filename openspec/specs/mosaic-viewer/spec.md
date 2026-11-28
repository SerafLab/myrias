# mosaic-viewer Specification

## Purpose

Позволяет рассматривать Мозаику: издалека видеть Эскиз целиком, приближаться до отдельных Постеров и узнавать, какой фильм в Клетке.

## Requirements

### Requirement: Whole Mosaic on open
The system SHALL show the whole Mosaic (Мозаика) fitted into the viewing area when it is first displayed and after the format or grid width changes.

#### Scenario: Format change refits the view
- **WHEN** the user is zoomed in and switches the format from 16:9 to 1:1
- **THEN** the new Mosaic is shown whole, fitted into the viewing area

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
The system SHALL show the Posters in the visible area with enough detail to read their titles when the user zooms in, and SHALL keep panning and zooming smooth at the maximum grid width.

#### Scenario: Reading a title close up
- **WHEN** the user zooms in until one Poster fills about a third of the viewing area
- **THEN** that Poster's title is legible

### Requirement: Film tooltip
The system SHALL show the title and year of the film in a Cell (Клетка) when the user hovers over it with a pointer or taps it on a touch screen. The tooltip SHALL disappear when the pointer leaves the Mosaic or the user taps outside the Mosaic.

#### Scenario: Hover on desktop
- **WHEN** the user hovers over a Cell
- **THEN** a tooltip next to the pointer shows that film's title and year

#### Scenario: Tap on a phone
- **WHEN** the user taps a Cell without dragging
- **THEN** the tooltip for that Cell appears, and a drag does not open a tooltip

### Requirement: Layout on wide and narrow screens
The system SHALL place the Sketch controls next to the Mosaic on wide screens and below the Mosaic on narrow screens, without horizontal page scrolling.

#### Scenario: Phone width
- **WHEN** the site is opened on a 375 px wide screen
- **THEN** the Mosaic is shown above the controls, both fit the screen width and the page does not scroll horizontally
