# Haze

**Mesh gradients, by hand.**

A small studio for soft, atmospheric gradients. Drag the color anchors, tune the spread and grain, borrow a preset, then export a 2400 × 1800 PNG or copy the CSS.

[**Open Haze →**](https://kasyou.github.io/haze/) &nbsp;·&nbsp; [Report an issue](https://github.com/Kasyou/haze/issues)

![Haze with the Dusk mesh gradient](preview.png)

## What it is

A four-colour mesh gradient is essentially a set of soft color fields bleeding into each other. Haze makes those fields visible and touchable: every color is a draggable anchor on the canvas, and everything else adjusts around it.

The result is useful in a few places: a hero background, a poster wash, an app splash, or just a nice thing to look at for a minute. The PNG is the real output; the CSS is a lightweight approximation you can drop into a page.

## Make one

1. Drag the round color anchors around the canvas.
2. Click a swatch in **Palette** to change a color, or **+ Add color** for another anchor (up to six).
3. Tune **Spread** (how far each color reaches) and **Grain** (the paper-like noise).
4. Pick one of the six presets, or hit **Shuffle** for a generated palette.
5. **Export PNG** for a 2400 × 1800 file, or **Copy CSS** for a layered radial-gradient version.

The current preset is in the URL, so `#ink`, `#ember`, `#ocean` and friends can be shared. Once you edit anything, the badge switches to **Custom** and the URL goes back to the base page.

## Features

- Draggable color anchors; arrow keys nudge the focused anchor.
- Base color plus up to six color fields.
- Spread and grain controls, live canvas preview.
- Six curated presets: Dusk, Ember, Sorbet, Ocean, Meadow, Ink.
- A shuffle that generates a harmonious palette and layout.
- Exact 2400 × 1800 PNG export.
- Copyable CSS with layered `radial-gradient()`s (and `background-blend-mode: screen` for dark bases).
- No frameworks, no build step, no network requests after load.

## A note on the CSS

The canvas is the reference. The copied CSS is an approximation: it translates every anchor into a radial-gradient layer, but it cannot reproduce the canvas grain or the exact vignette. Dark presets get `background-blend-mode: screen` to get closer to the luminous canvas blend. Use the PNG if you need the precise result.

## Controls

| Input | Action |
| --- | --- |
| Drag an anchor | Move that color field |
| Arrow keys on a focused anchor | Nudge it (Shift for bigger steps) |
| Palette swatch | Change the color |
| Spread / Grain sliders | Change the reach and texture |
| Preset tile | Load a preset |
| Shuffle | Generate a new palette and layout |
| Copy CSS | Copy the CSS approximation |
| Export PNG | Download the 2400 × 1800 render |

## Run it locally

There is nothing to install:

```bash
python -m http.server 4175
```

Open <http://localhost:4175>. Opening `index.html` directly also works.

## Under the hood

- **Canvas 2D** at 1200 × 900 for the preview; the same renderer runs at 2400 × 1800 for export.
- **Color fields** are radial gradients with eased alpha stops. Dark bases use the `screen` composite operation, which keeps the overlap luminous instead of muddy; light bases use normal source-over blending.
- **Grain** is a generated 256 × 256 noise tile drawn with `overlay` compositing at a low alpha.
- **Anchors** are DOM buttons positioned over the canvas, so they are draggable, focusable, and keyboard-accessible without redrawing the UI.
- **Presets and shuffle** are plain data; four to six colors, normalized positions, spread, grain.
- **CSS export** builds one `radial-gradient()` per anchor, reversed to match the canvas paint order.

No dependencies.

## Project layout

```
haze/
├── index.html      # markup and controls
├── styles.css      # light studio UI
├── app.js          # gradient renderer, anchors, presets, exports
├── favicon.svg
├── preview.png
└── LICENSE
```

## License

MIT — see [LICENSE](LICENSE). Make something soft.
