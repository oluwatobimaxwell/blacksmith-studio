import { colors as forgeColors } from '../forge/colors'

/**
 * Sage palettes. Forge's semantic tokens and layer styles name `day`
 * and `night` directly, so repainting those two ramps carries the whole
 * forge surface over: cool greys in light mode, near-black in dark,
 * with the green left to the brand.
 */
export const colors = {
  ...forgeColors,
  night: {
    canvas: '#09090a',
    sunken: '#050506',
    rail: '#070708',
    spotlight: '#0c0c0d',
    subtle: '#101112',
    paper: '#141516',
    raised: '#1a1b1d',
    line: '#232427',
    lineStrong: '#2e3034',
    ink: '#f1f2f3',
    inkSubtle: '#d2d4d7',
    inkMuted: '#a1a4a9',
    inkFaint: '#7d8086',
  },
  day: {
    canvas: '#f2f3f5',
    sunken: '#e8e9ec',
    rail: '#e8e9ec',
    spotlight: '#e6e8eb',
    subtle: '#f5f6f7',
    paper: '#ffffff',
    raised: '#f7f8f9',
    line: '#e4e6e9',
    lineStrong: '#d1d4d9',
    ink: '#111214',
    inkSubtle: '#2b2e33',
    inkMuted: '#53575e',
    inkFaint: '#6b7078',
  },
  slate: {
    50: '#f2f3f5',
    100: '#f5f6f7',
    200: '#e4e6e9',
    300: '#d1d4d9',
    400: '#a1a4a9',
    500: '#7d8086',
    600: '#53575e',
    700: '#2e3034',
    800: '#232427',
    900: '#141516',
  },
}
