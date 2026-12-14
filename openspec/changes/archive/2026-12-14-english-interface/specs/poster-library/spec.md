## MODIFIED Requirements

### Requirement: Library from a static index
The system SHALL load the Library (Библиотека) from a static index file served with the site. Each entry SHALL describe one Poster (Постер): a unique identifier, the film title in Russian and in English, the release year, its genres, the Poster image reference and the Poster color. Every entry SHALL have a Poster image reference. The site SHALL NOT need its own server or an API key to load the Library.

#### Scenario: Library loads on start
- **WHEN** the user opens the site
- **THEN** the Library is loaded from the static index and the number of available Posters is known before the first Mosaic is assembled

#### Scenario: Index cannot be loaded
- **WHEN** the static index is missing or malformed
- **THEN** the site shows a message in English that the Library could not be loaded and does not show a Mosaic

#### Scenario: Entry without a Poster image
- **WHEN** an index entry has no Poster image reference or only one of the two titles
- **THEN** the index is treated as malformed
