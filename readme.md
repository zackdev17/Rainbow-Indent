<p align="center">
  <img src="https://raw.githubusercontent.com/zackdev17/rainbow-indent/main/icon.png" alt="Rainbow-Icon" width="110">
</p>

# Rainbow Indent

Losing track of which block you are in while coding on a small screen? `Rainbow Indent` for the Acode editor colors every indentation level and draws branch lines to each nested block, so the structure of your code is clear at a glance.

## Development

```sh
git clone https://github.com/zackdev17/rainbow-indent.git
cd rainbow-indent
zip rainbow-indent.zip plugin.json main.js readme.md icon.png preview.jpg qris.jpg panel.jpg LICENCE
```

No build step is required. Install `rainbow-indent.zip` in Acode through **Plugins > + > Local**.

## Features

- **Rainbow Guides**: Twelve indentation levels, each with its own color. Deeper levels repeat the sequence.
- **Branch Lines**: Dashed lines with horizontal connectors point to every line that opens a block, including `} else {` and `}) => {` lines.
- **Sidebar Settings Panel**: Pick colors, presets, intensity, line width, and cursor animation in one place, with live preview.
- **Word Wrap Support**: Guides stay aligned when long lines wrap.
- **Smooth Cursor Animation**: The text cursor blinks in the VS Code "expand" style. It shrinks to the center and grows back, and in rainbow mode it changes color on every blink.
- Built for CodeMirror 6.

### Settings Panel

Tap the Rainbow Indent icon in the Acode sidebar to open the settings panel. Every change is applied to the editor instantly.

| Section | Options |
| --- | --- |
| Enabled | Turn the plugin on or off |
| Indent colors | Pick each of the twelve level colors, or choose a preset (Rainbow, Pastel, Ocean, Sunset, Mono). Adjust intensity and line width |
| Branch lines | Show or hide branches, branch color, and intensity |
| Cursor animation | Rainbow (expand with a color change on every blink), Expand, or Default. Adjust the blink duration |

Use **Reset to defaults** at the bottom of the panel to restore the original look.

The plugin requires the **DOM** editor renderer. Branch lines are white by default, so they are best suited to dark themes unless you change the branch color.

### Preview

| Result | Settings Panel |
| :---: | :---: |
| <img src="https://raw.githubusercontent.com/zackdev17/rainbow-indent/main/preview.jpg" width="300" alt="Rainbow Indent running in Acode"> | <img src="https://raw.githubusercontent.com/zackdev17/rainbow-indent/main/panel.jpg" width="300" alt="Rainbow Indent settings panel in the Acode sidebar"> |

## Feature Requests

Have an idea that would make Rainbow Indent better? Share it with us.

[Request a Feature](https://github.com/zackdev17/rainbow-indent/issues)

## Bug Reports

Found a problem? Please include your Acode version and a screenshot.

[Report a Bug](https://github.com/zackdev17/rainbow-indent/issues)

## Contributions

Pull requests for bug fixes and new features are welcome.

[Contribute to Rainbow Indent](https://github.com/zackdev17/rainbow-indent/pulls)

## Support Me?

If Rainbow Indent makes your coding easier, you can support the project by scanning the DANA QRIS below. Thank you for your support!

<p align="center">
  <img src="https://raw.githubusercontent.com/zackdev17/rainbow-indent/main/qris.jpg" alt="DANA QRIS" width="240">
</p>

> [Leave a star on GitHub](https://github.com/zackdev17/rainbow-indent)
