/** The attribute a step points at. One constant so the spread and the
 *  query cannot drift. */
export const TOUR_ATTRIBUTE = 'data-tour'

/**
 * Mark an element as something a tour can point at.
 *
 * ```tsx
 * <Button {...tourAnchor('start-sprint')}>Start the sprint</Button>
 * ```
 *
 * A spread onto an element that already exists rather than a wrapper
 * around it: a tour that changes the DOM to describe it is a tour
 * that changes the layout of a page whether or not anybody is taking
 * it.
 *
 * Undefined in, nothing out, so a component that takes an optional
 * anchor spreads this unconditionally instead of writing the ternary
 * at every such site.
 */
export function tourAnchor(id?: string): Record<string, string> {
  return id ? { [TOUR_ATTRIBUTE]: id } : {}
}

/** The element a step is about, or `null` when this screen has none.
 *  Null is an ordinary answer: a step about a control that is not
 *  rendered yet is skipped, not drawn pointing at nothing. */
export function findAnchor(id: string): HTMLElement | null {
  if (typeof document === 'undefined') return null
  return document.querySelector<HTMLElement>(`[${TOUR_ATTRIBUTE}="${id}"]`)
}
