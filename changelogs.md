# Changelog

## [1.0.3] - Update

### Added
- Added 6 more indentation colors, for a total of 12 level colors. Deeper levels repeat the sequence.
- Extended every preset (Rainbow, Pastel, Ocean, Sunset, Mono) to 12 colors.
- The settings panel now shows all 12 color swatches, and the live preview shows 12 nested levels.

### Improved
- More accurate branch lines. Lines such as `} else {`, `}) => {`, and `} catch (error) {` now get their own branch, because they open a new block.
- Branch endings are now correct in long blocks. The last branch of a block is detected up to 2000 lines ahead, instead of 300.
- Faster rendering in large files, because indentation results are cached for each document version.
- Existing saved color setups are kept. The new levels use the default colors until you change them.

## [1.0.2] - Update

### Added
- Added a sidebar settings panel to configure Rainbow Indent directly in Acode.
- Added color presets: Rainbow, Pastel, Ocean, Sunset, and Mono.
- Added individual color customization for each indentation level.
- Added controls for indentation guide opacity and thickness.
- Added branch line settings, including visibility, color, and opacity controls.
- Added cursor animation options: Rainbow, Expand, and Default.
- Added a live preview to see configuration changes instantly.

### Improved
- Improved cursor animations with smoother expand effects.
- Improved Word Wrap support to keep indentation guides properly aligned when code lines wrap.
- Improved the plugin configuration experience through the new settings panel.

## [1.0.1] - Initial Release

### Added
- Initial release of Rainbow Indent for Acode.
- Added rainbow-colored indentation guides to distinguish indentation levels.
- Added branch lines to make code block relationships easier to follow.
- Added support for the CodeMirror 6 editor.
