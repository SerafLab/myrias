## MODIFIED Requirements

### Requirement: Posters stay sharp when zoomed in
The system SHALL show the Posters in the visible area with enough detail to recognize the film when the user zooms in, and SHALL keep panning and zooming smooth at the maximum grid width.

#### Scenario: Reading a title close up
- **WHEN** the user zooms in until one Poster fills about a third of the viewing area
- **THEN** that Poster is shown sharp enough to read the title printed on it

### Requirement: Film tooltip
The system SHALL show the Russian title and the year of the film in a Cell (Клетка) when the user hovers over it with a pointer or taps it on a touch screen. The tooltip SHALL disappear when the pointer leaves the Mosaic or the user taps outside the Mosaic.

#### Scenario: Hover on desktop
- **WHEN** the user hovers over a Cell
- **THEN** a tooltip next to the pointer shows that film's Russian title and year

#### Scenario: Tap on a phone
- **WHEN** the user taps a Cell without dragging
- **THEN** the tooltip for that Cell appears, and a drag does not open a tooltip

## ADDED Requirements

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
