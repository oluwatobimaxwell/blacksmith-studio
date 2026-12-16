import { LINE_HEIGHT_PX, TEXTAREA_PAD_Y_PX } from '../types'

/** The most the composer's box grows to, in pixels: `maxRows` lines and its padding. */
export function composerMaxHeight(maxRows: number): number {
  return maxRows * LINE_HEIGHT_PX + TEXTAREA_PAD_Y_PX * 2
}
