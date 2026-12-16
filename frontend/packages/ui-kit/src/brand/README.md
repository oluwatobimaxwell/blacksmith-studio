# Blacksmith — Logo Package

**Version 1.0** · April 2026

The official Blacksmith logo package. Use these files exactly as provided — do not redraw, recolor, or modify the mark or wordmark.

---

## What's in the package

### Vector files (SVG)

These are the master files. Use them whenever possible — they scale perfectly from 16px to billboard size.

| File                          | Purpose                                                                                                                                 |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `blacksmith-mark-light.svg`   | The mark with Artemis gradient, on transparent background. Use on light surfaces (paper, canvas).                                       |
| `blacksmith-mark-dark.svg`    | The mark in lighter Artemis variant, for use on dark surfaces (rail, deep).                                                             |
| `blacksmith-mark-solid.svg`   | Solid Artemis 500, no gradient. For print, single-color contexts, or anywhere a flat color is required.                                 |
| `blacksmith-mark-mono.svg`    | Pure black mark on transparent. For embossing, watermarks, single-color print, or use when color is unavailable.                        |
| `studio-mark.svg`             | Blacksmith Studio's logo, the agent's prompt on its green tile. For Studio's app and website; everything else uses the Blacksmith mark. |
| `blacksmith-lockup-light.svg` | Mark + "Blacksmith" wordmark on one line. For light surfaces. The default lockup.                                                       |
| `blacksmith-lockup-dark.svg`  | Same lockup, in dark-mode colors (lighter mark, white wordmark).                                                                        |

### Raster exports (PNG)

Pre-rendered PNGs at common sizes. Inside `png/`. Use these when SVG isn't supported (older systems, some image fields, OS icons).

- **Mark** in 32, 64, 128, 256, 512, and 1024px (light variant; dark variant in 512 and 1024 only).
- **Lockup** at 1024px (both light and dark).
- **Favicons** at 16, 32, and 48px.

For other sizes, render from the SVG yourself — you'll always get sharper results than scaling a PNG.

---

## When to use which file

### Most common decisions

- **App or website with a light background** → `blacksmith-mark-light.svg` (mark alone) or `blacksmith-lockup-light.svg` (with wordmark).
- **App or website with a dark background** → `blacksmith-mark-dark.svg` or `blacksmith-lockup-dark.svg`. Note that the dark variant is _not_ the same as the light one inverted; it uses lighter Artemis stops for visibility against slate.
- **Favicon** → `png/favicon-32.png` (for `<link rel="icon">`).
- **App icon (iOS / Android / desktop)** → `blacksmith-mark-light.svg` rendered at 1024px (`png/blacksmith-mark-light-1024.png`).
- **README header / GitHub** → `blacksmith-lockup-light.svg`.
- **Print materials, business cards, certificates** → `blacksmith-mark-solid.svg` for clean reproduction; `blacksmith-mark-mono.svg` if printing in single ink.
- **Embossing or watermarks** → `blacksmith-mark-mono.svg`.

### Mark vs. lockup

- Use the **lockup** (mark + wordmark) when context doesn't make the brand obvious — marketing materials, third-party sites, headers on external content.
- Use the **mark alone** when context does make the brand obvious — inside the product, app icons, favicons, social profile pictures.

### When in doubt

Use the lockup. The mark alone takes brand recognition for granted; the lockup never does.

---

## Rules

These are not suggestions.

1. **Do not redraw the mark.** The geometry is precise. Use the SVG.
2. **Do not change the colors.** The Artemis Blue values are part of the brand. The package contains every variant you should need.
3. **Do not stretch or distort.** Always scale uniformly.
4. **Do not place on busy backgrounds.** The mark needs surrounding space to read.
5. **Maintain clear space.** Keep at least the height of the mark's notch as empty space on all sides.
6. **Do not add effects.** No drop shadows, no glows, no outlines, no rotations. The mark is finished.
7. **Do not pair with other marks.** The Blacksmith mark stands alone or in lockup with its own wordmark only.
8. **Minimum size.** The mark should never appear smaller than 16px (favicon size). Below that, it stops being readable.

---

## Wordmark notes

The wordmark in the lockup files is rendered as outlined SVG paths — meaning the file is self-contained and renders the same on every system, regardless of which fonts are installed.

The current wordmark is set in **Poppins Bold**, used as a stand-in for **Inter SemiBold** (which Blacksmith's brand uses but which wasn't available during package generation). For the v1.1 release, the wordmark will be re-cut in Inter SemiBold. Visually similar; the swap will be a near-imperceptible refinement rather than a substantive change.

---

## What's not in this package (yet)

- ICO format for legacy Windows favicons.
- Apple Touch Icon variants (180×180 with rounded corners stripped).
- Adobe Illustrator (`.ai`) source files.
- High-resolution PSDs.
- Animated logo variants.
- Brand guidelines beyond logo usage (typography, voice, imagery).

If you need any of these, ask — they're easy to generate from the master SVGs.

---

## Questions

If a use case isn't covered here, default to: _use the lockup, on a clean background, at a comfortable size, in the variant matching the surface's lightness._

The brand is built on restraint. The mark earns its impact by not being everywhere.
