import type { ScreenBox } from './snip-types'

/** Where a frame's page is drawn on screen: its box less the border, which is the page's viewport. */
export function frameContentBox(frame: Element): ScreenBox {
  const box = frame.getBoundingClientRect()
  return {
    left: box.left + frame.clientLeft,
    top: box.top + frame.clientTop,
    width: frame.clientWidth,
    height: frame.clientHeight,
  }
}
