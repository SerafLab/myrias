# share-link Specification

## Purpose
Lets the user pass a Mosaic to someone else, or keep it across reloads, as a Link (Ссылка): a page address that carries the Sketch, format, grid width and Tint.

## Requirements

### Requirement: Address follows the settings
After the user changes any Sketch, format, width or Tint setting, the system SHALL update the page address to the Link of the current settings without adding a browser history entry.

#### Scenario: Reload keeps the Mosaic
- **WHEN** the user types the Inscription «МАМА», sets the width to 60 and reloads the page
- **THEN** the Mosaic of «МАМА» at width 60 is shown again

#### Scenario: Back button is not flooded
- **WHEN** the user drags the width slider and then presses the browser Back button
- **THEN** the browser leaves the site or returns to the page opened before it, not to an earlier width

### Requirement: Readable Link without defaults
The Link SHALL consist of readable query parameters and SHALL omit every value equal to the default. With all settings at their defaults the address SHALL have no query parameters.

#### Scenario: Default settings
- **WHEN** the user opens the site and changes nothing
- **THEN** the page address has no query parameters

#### Scenario: One changed setting
- **WHEN** the user changes only the Tint to 30%
- **THEN** the Link carries only the Tint

### Requirement: Only the visible layer is shared
The Link SHALL carry only the layer shown over the background: the Inscription or the Drawing. The values of the hidden layer SHALL NOT appear in the Link.

#### Scenario: Hidden Inscription stays private
- **WHEN** the user types «МАША», switches to the heart Drawing and shares the Link
- **THEN** the Link does not contain «МАША», and a recipient who switches to the Inscription sees the default «КИНО»

### Requirement: Opening a Link
When the page is opened with a Link, the system SHALL build the Mosaic from the settings in the Link and show the usual editor with the controls set to those settings.

#### Scenario: Recipient opens a Link
- **WHEN** a recipient opens a Link to a Linear gradient with the Inscription «С ДР» in Oswald at width 100 and Tint 0%
- **THEN** the recipient sees that Mosaic, and the controls show the Linear gradient, «С ДР», Oswald, width 100 and Tint 0%

#### Scenario: Same Library, same Posters
- **WHEN** a Link is opened while the Library is unchanged since the Link was made
- **THEN** every Cell holds the same Poster as for the author

### Requirement: Invalid values fall back
For every value in a Link that is unknown or out of range, the system SHALL use the default or the nearest allowed value for that setting, SHALL open the other settings as given and SHALL NOT show an error.

#### Scenario: Removed Drawing
- **WHEN** a Link names a Drawing that does not exist
- **THEN** the default Drawing is shown over the background from the Link

#### Scenario: Width beyond the Library
- **WHEN** a Link sets a width larger than the Library allows for its format
- **THEN** the Mosaic is built at the largest allowed width

### Requirement: Share button
The controls panel header SHALL show a «Поделиться» button. On a touch device that offers the system share menu, the button SHALL open that menu with the Link. Otherwise the button SHALL copy the Link to the clipboard and announce «Ссылка скопирована».

#### Scenario: Share on a phone
- **WHEN** the user presses «Поделиться» on a phone
- **THEN** the system share menu opens with the Link

#### Scenario: Copy on a computer
- **WHEN** the user presses «Поделиться» on a computer
- **THEN** the Link is in the clipboard and the message «Ссылка скопирована» appears

#### Scenario: Copy is refused
- **WHEN** the browser refuses access to the clipboard
- **THEN** the system asks the user to copy the address from the address bar

### Requirement: Card in messengers
The site SHALL provide a link preview card with the site name, a short description and a static image without Posters. The card SHALL be the same for every Link.

#### Scenario: Link sent in a messenger
- **WHEN** a Link is pasted into a messenger that shows link previews
- **THEN** the preview shows the site name, the description and the site image
