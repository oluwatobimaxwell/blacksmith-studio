export const colors = {
  artemis: {
    50: '#f7f7f8',
    100: '#ececf1',
    200: '#d9d9e3',
    300: '#b4b4c0',
    400: '#8e8ea0',
    500: '#1a1a1a',
    600: '#0d0d0d',
    700: '#000000',
    800: '#000000',
    900: '#000000',
  },
  // The dark mode's own surfaces. Not a step of the `slate` ramp —
  // dark mode drops below `slate.900` to near-black and needs values
  // between the ones that scale offers. Named here rather than written
  // as hexes at each use because `semantic-tokens.ts` and the canvas
  // palette both have to land on the same greys, and transcription is
  // how they stopped agreeing last time.
  night: {
    canvas: '#0d0d0d',
    // A step below the canvas, for chrome that should sit deeper than the page, such as a studio's rail.
    sunken: '#080808',
    paper: '#1a1a1a',
    subtle: '#262626',
    raised: '#2a2a2a',
    spotlight: '#1f1f1f',
  },
  slate: {
    50: '#fafafa',
    100: '#f4f4f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },
  ok: {
    500: '#10a37f',
    soft: '#ecfdf5',
    line: '#a7f3d0',
  },
  warn: {
    500: '#d97706',
    soft: '#fef7e6',
    line: '#fcd9a3',
  },
  danger: {
    500: '#dc2626',
    soft: '#fdebeb',
    line: '#fbb6b6',
  },
  // A red-orange between danger and warn, for a scale of how bad where the step below the worst must still read
  // as the same family: a high-severity finding beside a critical one.
  ember: {
    500: '#f4603c',
  },
}
