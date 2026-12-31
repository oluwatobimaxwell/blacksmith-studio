/** One of a screen's overlays, as Studio is told of it: whether one is open, and the shade it lays over the screen,
 *  which Studio lays over the rest of its page. */
export interface AppOverlay {
  open: boolean
  /** A CSS colour, such as "rgba(0, 0, 0, 0.5)". */
  background: string
  /** A CSS backdrop filter of blurs and tones only, such as "blur(4px)"; "none" for none. */
  backdropFilter: string
}

export const NO_OVERLAY: AppOverlay = { open: false, background: 'transparent', backdropFilter: 'none' }

// A colour by name or function, and a filter only of functions that take a number: neither can reach a URL.
const COLOUR = /^(#[0-9a-f]{3,8}|[a-z]+|(rgb|rgba|hsl|hsla)\([\d.,%\s/]+\))$/i
const FILTER = /^(none|((blur|brightness|contrast|grayscale|saturate|opacity)\(\s*[\d.]+(px|%)?\s*\)\s*)+)$/i

/** The overlay a screen told of, kept to a colour and a filter Studio can draw; none where it says nothing usable. */
export function appOverlayOf(params: unknown): AppOverlay {
  if (!params || typeof params !== 'object') return NO_OVERLAY
  const { open, background, backdropFilter } = params as Partial<AppOverlay>
  if (open !== true) return NO_OVERLAY
  return {
    open: true,
    background: typeof background === 'string' && COLOUR.test(background.trim()) ? background.trim() : 'transparent',
    backdropFilter:
      typeof backdropFilter === 'string' && FILTER.test(backdropFilter.trim()) ? backdropFilter.trim() : 'none',
  }
}

/** Whether two overlays look the same, so a screen tells Studio only of a change. */
export const sameOverlay = (a: AppOverlay, b: AppOverlay) =>
  a.open === b.open && a.background === b.background && a.backdropFilter === b.backdropFilter
