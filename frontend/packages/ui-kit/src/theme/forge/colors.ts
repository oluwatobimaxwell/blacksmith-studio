import { colors as classicColors } from '../colors'

/**
 * Forge palettes. The classic ramps stay so raw references such as
 * `artemis.400` keep resolving; `slate` and `night` take forge values
 * under the same names, and `day` is the warm light-mode counterpart
 * of `night`.
 */
export const colors = {
  ...classicColors,
  night: {
    canvas: '#0d0d0d',
    // A step below the canvas, for chrome that should recede behind the page, such as a studio's rail.
    sunken: '#080808',
    rail: '#111111',
    spotlight: '#121212',
    subtle: '#141414',
    paper: '#171717',
    raised: '#1e1e1e',
    line: '#262626',
    lineStrong: '#333333',
    ink: '#f2f2f0',
    // Secondary text kept bright enough to read at a glance on the near-black canvas, as Claude's is.
    inkSubtle: '#e0e0dd',
    inkMuted: '#b8b8b5',
    inkFaint: '#999996',
  },
  day: {
    canvas: '#fbfbf9',
    sunken: '#f1f0ed',
    rail: '#f1f0ed',
    spotlight: '#efeeea',
    subtle: '#f1f0ed',
    paper: '#ffffff',
    raised: '#f6f5f2',
    line: '#e7e6e1',
    lineStrong: '#d5d4ce',
    ink: '#0b0b0b',
    inkSubtle: '#2e2e2a',
    inkMuted: '#55554f',
    inkFaint: '#6e6e69',
  },
  // Warm neutrals under the classic step names, so components that
  // reach for a raw `slate.300` sit on the warm canvas without a cast.
  slate: {
    50: '#fbfbf9',
    100: '#f1f0ed',
    200: '#e7e6e1',
    300: '#d5d4ce',
    400: '#a6a6a3',
    500: '#7f7f7c',
    600: '#55554f',
    700: '#333333',
    800: '#262626',
    900: '#171717',
  },
  mint: {
    50: '#dff3e7',
    100: '#bfe8cf',
    200: '#7acb9c',
    300: '#6ee7a0',
    400: '#5fd08f',
    500: '#2f9a5d',
    600: '#329d5f',
    700: '#2e9d5d',
    800: '#17663d',
    900: '#0f4a2c',
    tint: '#f1f8f3',
    nightTint: '#142019',
    nightSoft: '#1b3d2a',
    nightLine: '#234a33',
    nightMid: '#236b43',
    nightHigh: '#34a463',
    ink: '#0b0f0c',
  },
  ok: {
    400: '#4cc38a',
    500: '#1a7a4d',
    soft: '#e8f6ee',
    line: '#b7e2c8',
    nightSoft: '#11261b',
    nightLine: '#1d4a33',
  },
  warn: {
    400: '#e9b44c',
    500: '#92640d',
    soft: '#fbf3e2',
    line: '#ebd3a0',
    nightSoft: '#2a2010',
    nightLine: '#5a4418',
  },
  danger: {
    400: '#f07a6a',
    500: '#b8402f',
    soft: '#fbece9',
    line: '#edbdb5',
    nightSoft: '#2a1412',
    nightLine: '#5a2a24',
  },
}
