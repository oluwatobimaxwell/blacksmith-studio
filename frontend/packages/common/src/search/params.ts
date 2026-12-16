/**
 * Every URL key search owns, in one place.
 *
 * Two surfaces write to the same query string — the palette, and the
 * `new` verb's compose intent — over whatever page is still rendered
 * underneath. Naming them together is what makes a collision
 * something you can see rather than something you find.
 */

/** Presence opens the palette. The value is a flag, never content. */
export const SEARCH_PALETTE_PARAM = 'searchPalette'

/** The flag's only value. What the reader typed lives in its own key
 *  rather than in this one: a single key would have to tell "open with
 *  nothing typed" apart from the query, and any sentinel it picked
 *  would be a query somebody could type. */
export const SEARCH_PALETTE_OPEN = '1'

/** What is in the palette's field. Absent until something is typed. */
export const SEARCH_QUERY_PARAM = 'search'
