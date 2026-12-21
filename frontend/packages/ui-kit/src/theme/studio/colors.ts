import { colors as forgeColors } from '../forge/colors'

/**
 * Studio's palettes: forge's, with its dark ramp lifted to a softer, neutral grey. Forge's semantic tokens and layer
 * styles name `night` directly, so repainting that ramp carries every surface over. Light mode is forge's own.
 */
export const colors = {
  ...forgeColors,
  night: {
    canvas: '#191919',
    sunken: '#141414',
    rail: '#1f1f1f',
    spotlight: '#1f1f1f',
    subtle: '#232323',
    paper: '#212121',
    raised: '#2e2e2e',
    line: '#2c2c2c',
    lineStrong: '#3d3d3d',
    ink: '#efefef',
    inkSubtle: '#dedede',
    inkMuted: '#b4b4b4',
    inkFaint: '#9c9c9c',
  },
}
