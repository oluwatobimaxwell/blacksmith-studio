import { colors } from '../../theme/colors'

/**
 * The theme a canvas is given, as literal values.
 *
 * CSS custom properties do not cross an iframe boundary, and the frame
 * can't read anything from the app anyway — so the palette has to be
 * written into the document rather than inherited.
 *
 * Derived from `theme/colors.ts` rather than transcribed from it. An
 * earlier version hand-copied a blue-tinted ramp while claiming to
 * mirror the kit's tokens — the kit's `slate` is neutral grey and its
 * `artemis` accent is near-black, so every generated canvas rendered
 * in a palette the product does not use, under a comment asserting the
 * opposite. Indexing the scale makes "keep them in step" mechanically
 * true instead of an instruction someone has to remember.
 *
 * Keyed by the custom property name rather than by a friendlier one, so
 * that the list of variables a canvas may use exists once. The earlier
 * shape named all nine in four places — an interface, two palettes, and
 * the serialiser — and only three of the four were type-checked against
 * each other.
 *
 * Agents are told to reach for these variables instead of hard-coding
 * colours, which is what lets a generated view follow light and dark
 * mode without knowing which one it is in.
 */

const LIGHT = {
  '--canvas-bg': colors.slate[50],
  '--canvas-surface': '#ffffff',
  '--canvas-raised': colors.slate[100],
  '--canvas-ink': colors.slate[900],
  '--canvas-ink-subtle': colors.slate[700],
  '--canvas-muted': colors.slate[500],
  '--canvas-border': colors.slate[200],
  '--canvas-accent': colors.artemis[500],
  '--canvas-accent-soft': colors.artemis[50],
} as const

const DARK: Record<keyof typeof LIGHT, string> = {
  // Dark mode drops below the slate ramp to the same near-blacks
  // `semantic-tokens.ts` uses, from the one place they are named.
  '--canvas-bg': colors.night.canvas,
  '--canvas-surface': colors.night.paper,
  '--canvas-raised': colors.night.raised,
  '--canvas-ink': '#ffffff',
  '--canvas-ink-subtle': colors.slate[200],
  '--canvas-muted': colors.slate[400],
  '--canvas-border': colors.night.raised,
  // `accent` inverts to white in dark mode, per the same token file.
  '--canvas-accent': '#ffffff',
  '--canvas-accent-soft': colors.slate[800],
}

/** The palette for one colour mode, keyed by custom property name. */
export function canvasPalette(colorMode: 'light' | 'dark'): Record<string, string> {
  return colorMode === 'dark' ? DARK : LIGHT
}

/** The same palette written as CSS declarations, for the stylesheet the
 *  document is built with. */
export function paletteVariables(colorMode: 'light' | 'dark'): string {
  return Object.entries(canvasPalette(colorMode))
    .map(([name, value]) => `${name}: ${value}`)
    .join(';\n    ')
}
