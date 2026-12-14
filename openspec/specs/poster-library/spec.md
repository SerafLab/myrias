# poster-library Specification

## Purpose

Определяет Библиотеку — набор Постеров, из которых собирается Мозаика, — её загрузку из статического индекса и тестовую Библиотеку для работы без TMDB.

## Requirements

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

### Requirement: Realistic color distribution in the test Library
The test Library SHALL reproduce the uneven colors of real film posters: dark, red and orange Posters SHALL be common, while saturated green, light blue and pastel Posters SHALL be rare.

#### Scenario: Dark Posters prevail over green ones
- **WHEN** the colors of the test Library are counted
- **THEN** dark Posters outnumber saturated green Posters by at least five to one

### Requirement: Test Library for automated tests
The system SHALL provide a test Library of 10 000 generated Posters with invented titles and years for automated tests. Generation SHALL be deterministic: every run SHALL produce the same Posters. The site SHALL NOT load the test Library.

#### Scenario: Same Library on every build
- **WHEN** the test Library is generated twice
- **THEN** both runs produce identical entries

#### Scenario: Site uses the TMDB Library
- **WHEN** the user opens the site
- **THEN** the Mosaic is built from the TMDB Library, not from the test Library

### Requirement: TMDB Library selection
The TMDB Library SHALL contain up to 10 000 films from TMDB with the most user votes, excluding films marked as adult. Films without a Poster or a release date SHALL be skipped. Each film SHALL appear in the Library at most once.

#### Scenario: Most voted films
- **WHEN** the index is built
- **THEN** it contains the films with the most votes on TMDB, and none of them is marked as adult

#### Scenario: No duplicate films
- **WHEN** a film appears on two result pages because its vote count changed during the build
- **THEN** the index contains it once

#### Scenario: Film without a Poster
- **WHEN** a film among the most voted has no Poster on TMDB
- **THEN** it is left out and the Library has fewer than 10 000 Posters

### Requirement: TMDB Poster titles and image
For each film the index SHALL store its Russian and English titles. When TMDB has no title in a language, the English title SHALL be used, and the original title when there is no English one either. The Poster image SHALL be the English-language Poster when TMDB has one, otherwise TMDB's default Poster.

#### Scenario: Russian title
- **WHEN** a film has a Russian title on TMDB
- **THEN** its index entry has that Russian title and its English title

#### Scenario: Missing Russian title
- **WHEN** a film has no Russian title on TMDB
- **THEN** its Russian title in the index equals its English title

### Requirement: TMDB Poster color
The color of each TMDB Poster SHALL be the average color of its Poster image, so that the Poster seen from afar matches its Cell (Клетка).

#### Scenario: Dark poster with a bright spot
- **WHEN** a Poster is mostly black with a small bright logo
- **THEN** its color is dark

### Requirement: Index built outside the site
The TMDB index SHALL be built by a script that the developer runs manually with a TMDB token kept in a local file excluded from version control. The built index SHALL be stored with the site sources. Building, checking and running the site SHALL NOT require the TMDB token, and the token SHALL NOT reach the browser.

#### Scenario: Check without a token
- **WHEN** the project checks run on a machine without the TMDB token
- **THEN** they pass and the site works with the stored index

#### Scenario: Token missing for the index script
- **WHEN** the developer runs the index script without the token
- **THEN** it stops with a message about the missing token and leaves the stored index unchanged

### Requirement: TMDB attribution
The site SHALL credit TMDB as the source of film data and Posters with the TMDB logo, a link to TMDB and a notice that the product uses the TMDB API but is not endorsed or certified by TMDB. The credit SHALL be reachable on wide and narrow screens.

#### Scenario: Credit on a phone
- **WHEN** the site is opened on a 375 px wide screen
- **THEN** the TMDB logo, link and notice are on the page without horizontal scrolling
