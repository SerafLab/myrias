## MODIFIED Requirements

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
