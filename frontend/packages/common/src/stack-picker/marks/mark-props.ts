/** Every mark takes the same two things and nothing else.
 *
 *  `currentColor` throughout rather than a brand palette: these sit in
 *  a list beside our own type, in both colour modes, and three
 *  imported palettes would be the loudest thing on the panel. The
 *  selected row is already said by the control it sits in.
 */
export interface MarkProps {
  size?: number
  title?: string
}
