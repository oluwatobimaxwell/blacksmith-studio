/**
 * The 2px focus outline, 3px off the edge. Stated on every interactive
 * primitive rather than left to the global `:focus-visible` rule:
 * Chakra's own button and tab bases set `outline: none` at the same
 * specificity and are inserted later, and checkbox-like controls take
 * focus through a data attribute while the real input is hidden.
 */
export const focusOutline = {
  outline: '2px solid',
  outlineColor: 'focus',
  outlineOffset: '3px',
  boxShadow: 'none',
}

/** A hairline in the subtle line colour. */
export const hairline = '0 0 0 1px var(--chakra-colors-border-subtle)'

/** The site's well: a recessed track drawn with an inset hairline. */
export const wellShadow = 'inset 0 0 0 1px var(--chakra-colors-border-subtle)'

/** The active item in a well: a hairline plus a small drop. */
export const liftedShadow = `0 1px 2px rgba(0, 0, 0, 0.2), ${hairline}`

export const stateTransition = {
  transitionProperty: 'background-color, border-color, color, box-shadow, opacity',
  transitionDuration: 'fast',
  transitionTimingFunction: 'standard',
}

/** A solid ring in a colour token, drawn as a shadow so it takes no
 *  room in the layout. */
export const ring = (color: string, width = '1px') => `0 0 0 ${width} var(--chakra-colors-${color})`

/** A state ring drawn over the card's own shadow, so a marked card
 *  still sits on the page the way every card does. */
export const onCard = (shadow: string) => `${shadow}, var(--chakra-shadows-card)`
