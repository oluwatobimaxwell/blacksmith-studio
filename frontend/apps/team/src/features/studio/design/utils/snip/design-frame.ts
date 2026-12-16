/** Marks the Design page's frame, so a snip knows what it is taking a picture of. */
export const DESIGN_FRAME_ATTRIBUTE = 'data-design-frame'

/** The Design page's frame, when it is on screen. */
export function designFrame(): Element | null {
  return document.querySelector(`[${DESIGN_FRAME_ATTRIBUTE}]`)
}
