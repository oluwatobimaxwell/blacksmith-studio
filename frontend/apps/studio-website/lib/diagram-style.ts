/** How the site's diagrams draw over a wallpaper: one look for every line, label and box. */
export const DIAGRAM_LINE = 'rgba(255,255,255,0.45)'
export const DIAGRAM_LABEL = { fill: 'rgba(255,255,255,0.78)', fontSize: 11.5, letterSpacing: '0.08em' } as const
export const DIAGRAM_BOX = { fill: 'rgba(16,16,16,0.66)', stroke: 'rgba(255,255,255,0.22)' } as const
/** The box a diagram is about: darker, and edged brighter. */
export const DIAGRAM_HUB_BOX = { fill: 'rgba(10,10,10,0.78)', stroke: 'rgba(255,255,255,0.35)' } as const
/** A group of boxes that belong together, such as one stage of the work: a lighter wash behind them. */
export const DIAGRAM_GROUP = { fill: 'rgba(255,255,255,0.06)', stroke: 'rgba(255,255,255,0.18)' } as const
/** A dot that carries a key, against the plain white of one that does not. */
export const DIAGRAM_KEY = '#ffd27a'
/** Hides a diagram's motion for anyone who asks their system for less, and shows in its place what stands still
 *  (`diagram-still`), such as a line that otherwise changes as it plays. */
export const DIAGRAM_REDUCED_MOTION = {
  '.diagram-still': { display: 'none' },
  '@media (prefers-reduced-motion: reduce)': {
    '.diagram-motion': { display: 'none' },
    '.diagram-still': { display: 'inline' },
  },
}
