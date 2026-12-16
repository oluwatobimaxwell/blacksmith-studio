import { tokenAt } from '../../theme/utils/token-var'

/** Thin lines in ink at a low share: ink is the far end of the scale
 *  from any surface in either mode, where the border greys sit within
 *  a shade of it and vanish. */
export function gridGradient(percent: number): string {
  const line = tokenAt('ink', percent)
  return `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`
}

/** One grid cell as an SVG tile: a 1px line along its top and left
 *  edges, so tiles join into a grid. A data URI cannot read a CSS
 *  variable, so each colour mode gets its own tile. */
export function svgGridTile(cellPx: number, lineColor: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${cellPx}' height='${cellPx}'>` +
    `<path d='M${cellPx} 0.5H0.5V${cellPx}' fill='none' stroke='${lineColor}' stroke-width='1'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

/** Fades the grid out from a point high in the middle. The site's
 *  shape, with the stops pushed out (35%/80% to 45%/100%) so the fade is
 *  a soft edge and the grid stays present across a hero band. */
export const GRID_FADE_MASK = 'radial-gradient(85% 75% at 50% 25%, #000 45%, transparent 100%)'

/** The marketing site's own fade, tighter: the grid sits behind a hero
 *  and is gone well before the next section. */
export const SITE_GRID_FADE_MASK = 'radial-gradient(85% 75% at 50% 25%, #000 35%, transparent 80%)'
