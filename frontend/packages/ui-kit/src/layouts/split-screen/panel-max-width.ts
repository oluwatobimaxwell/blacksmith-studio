/** The panel's widest, as CSS: its own bound, and short of the content's least when one is set. */
export function panelMaxWidth(max: number | string, minContent: number | undefined): string {
  const bound = typeof max === 'number' ? `${max}px` : max
  return minContent == null ? bound : `min(${bound}, calc(100% - ${minContent}px))`
}
