## MODIFIED Requirements

### Requirement: Default Sketch
On first opening, the system SHALL show a ready Mosaic built from a default Sketch: a horizontal Linear gradient (Линейный градиент) from red on the left to blue on the right, and the Inscription «CINEMA».

#### Scenario: First visit
- **WHEN** the user opens the site for the first time
- **THEN** a Mosaic of the default Sketch is displayed without any input from the user

#### Scenario: Default gradient runs left to right
- **WHEN** the user opens the site for the first time
- **THEN** the leftmost column of Cells is red, the rightmost column is blue, and every Cell within one column has the same background color
