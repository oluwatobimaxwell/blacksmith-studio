/** One picture, taken in each colour mode. */
export interface ShowcaseImage {
  light: string
  dark: string
}

/** One scene the sign-in panel shows: the moment it is about, held as a card, over the Studio window it comes from. */
export interface ShowcaseSlide {
  id: string
  title: string
  body: string
  /** What the window shows, for anyone who cannot see it. The detail repeats it, so it has none of its own. */
  alt: string
  window: ShowcaseImage
  detail: ShowcaseImage & {
    /** The crop's width in pixels, taken at 2×: the card is drawn at half of it. */
    pixelWidth: number
  }
}
