/**
 * How wide a scene's card is drawn: half its pixel width, so a 2× screen
 * shows the crop pixel for pixel and every card's text at the app's own
 * size, the same as the form's. A narrower panel shrinks all of them by
 * the one factor, so they still match each other.
 */
const NARROW_SCALE = 0.8

export const cardWidth = (pixelWidth: number) => {
  const width = pixelWidth / 2
  return { lg: `${width * NARROW_SCALE}px`, xl: `${width}px` }
}
