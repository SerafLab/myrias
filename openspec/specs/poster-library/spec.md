# poster-library Specification

## Purpose

Определяет Библиотеку — набор Постеров, из которых собирается Мозаика, — её загрузку из статического индекса и тестовую Библиотеку для работы без TMDB.

## Requirements

### Requirement: Library from a static index
The system SHALL load the Library (Библиотека) from a static index file served with the site. Each entry SHALL describe one Poster (Постер): a unique identifier, the film title, the release year, its genres, the Poster image reference and the Poster color. The site SHALL NOT need its own server or an API key to load the Library.

#### Scenario: Library loads on start
- **WHEN** the user opens the site
- **THEN** the Library is loaded from the static index and the number of available Posters is known before the first Mosaic is assembled

#### Scenario: Index cannot be loaded
- **WHEN** the static index is missing or malformed
- **THEN** the site shows a message in Russian that the Library could not be loaded and does not show a Mosaic

### Requirement: Test Library
Until the TMDB Library is connected, the system SHALL use a test Library of 10 000 generated Posters, each with an invented title and year and an image drawn in its own color. Generation SHALL be deterministic: every run SHALL produce the same Posters.

#### Scenario: Same Library on every build
- **WHEN** the test Library is generated twice
- **THEN** both runs produce identical entries

#### Scenario: Posters are distinguishable
- **WHEN** the user zooms in on two neighboring Cells (Клетки)
- **THEN** each shows a Poster with its own title and design

### Requirement: Realistic color distribution in the test Library
The test Library SHALL reproduce the uneven colors of real film posters: dark, red and orange Posters SHALL be common, while saturated green, light blue and pastel Posters SHALL be rare.

#### Scenario: Dark Posters prevail over green ones
- **WHEN** the colors of the test Library are counted
- **THEN** dark Posters outnumber saturated green Posters by at least five to one
