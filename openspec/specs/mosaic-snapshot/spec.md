# mosaic-snapshot Specification

## Purpose
Lets the user take the Mosaic (Мозаика) away as a Snapshot (Снимок): an image file of the whole Mosaic, sized for a desktop or phone wallpaper and for sending to others.

## Requirements

### Requirement: Save image button
The controls panel header SHALL show a «Save image» button next to the «Share» button. The button SHALL be unavailable while the Library is loading or the Mosaic for the current settings is not yet shown. On a narrow screen pressing the button SHALL NOT collapse or expand the controls sheet.

#### Scenario: Button in the header
- **WHEN** the Mosaic is shown on a wide screen
- **THEN** the controls panel header shows «Save image» next to «Share»

#### Scenario: Collapsed sheet on a phone
- **WHEN** the controls sheet is collapsed to its header on a 375 px wide screen and the user taps «Save image»
- **THEN** preparing the Snapshot starts and the sheet stays collapsed

### Requirement: Snapshot shows the whole Mosaic as displayed
The Snapshot SHALL show every Cell (Клетка) of the Mosaic with the same Poster (Постер) as the viewer, in the same format and grid width, with the current Tint (Подкраска) applied. The Snapshot SHALL contain nothing but the Mosaic: no caption, logo or watermark.

#### Scenario: Snapshot matches the viewer
- **WHEN** the user saves the image of a 16:9 Mosaic at width 80 with Tint 30%
- **THEN** the Snapshot has 80 Cells across, each Cell holds the same Poster as in the viewer, and the Posters are tinted by 30%

#### Scenario: Zoomed in viewer
- **WHEN** the user has zoomed into a corner of the Mosaic and saves the image
- **THEN** the Snapshot still shows the whole Mosaic

### Requirement: Snapshot size
The longer side of the Snapshot SHALL be at most 3840 px for the 16:9 and 9:16 formats and at most 2560 px for the 1:1 format, and at least 90% of that. Every Cell SHALL be the same whole number of pixels in size with 2:3 proportions. The size SHALL NOT depend on the device or the viewing area.

#### Scenario: 4K wallpaper
- **WHEN** the user saves the image of a 16:9 Mosaic at width 80
- **THEN** the Snapshot is 3840 × 2160 px

#### Scenario: Phone format
- **WHEN** the user saves the image of a 9:16 Mosaic
- **THEN** the Snapshot is taller than it is wide and its height is between 3456 and 3840 px

### Requirement: Snapshot file
The Snapshot SHALL be a JPEG file named `myrias-16x9.jpg`, `myrias-1x1.jpg` or `myrias-9x16.jpg` after the Mosaic format.

#### Scenario: File name
- **WHEN** the user saves the image of a 1:1 Mosaic
- **THEN** the file is a JPEG named `myrias-1x1.jpg`

### Requirement: Preparing the Snapshot
While the Snapshot is being prepared, the system SHALL show the message «Preparing image… N%», where N is the share of Posters already processed, with a «Cancel» button. A Poster image that fails to load SHALL leave its Cell in the Poster's color, and the Snapshot SHALL still be produced. Pressing «Cancel» or changing any Sketch, format, width or Tint setting SHALL stop the preparation without producing a file. Panning, zooming and the controls SHALL stay usable during the preparation.

#### Scenario: Progress
- **WHEN** the user presses «Save image»
- **THEN** the message «Preparing image… 0%» appears and the percentage grows until the file is ready

#### Scenario: Poster image fails to load
- **WHEN** the TMDB image CDN does not return one of the Posters during the preparation
- **THEN** the Snapshot is produced and that Cell is filled with the Poster's color

#### Scenario: Cancel
- **WHEN** the user presses «Cancel» during the preparation
- **THEN** the message disappears and no file is saved or offered

#### Scenario: Settings change during the preparation
- **WHEN** the user changes the Inscription while the Snapshot is being prepared
- **THEN** the preparation stops, no file is saved or offered, and the new Mosaic is shown as usual

### Requirement: Handing over the Snapshot
On a touch device whose system share menu accepts image files, the system SHALL offer the ready Snapshot through that menu: the message SHALL change to «Image ready» with a «Save» button that opens the share menu with the file. Otherwise the system SHALL download the file as soon as it is ready. If the share menu refuses the file for a reason other than the user closing it, the system SHALL download the file instead.

#### Scenario: Phone
- **WHEN** the Snapshot is ready on a phone with a system share menu and the user taps «Save»
- **THEN** the system share menu opens with the image file, from which it can be saved to the photo library or sent to a messenger

#### Scenario: Computer
- **WHEN** the Snapshot is ready on a computer
- **THEN** the browser downloads `myrias-<format>.jpg` without further action

#### Scenario: User closes the share menu
- **WHEN** the user closes the share menu without choosing an action
- **THEN** nothing else happens and no download starts
