import type { MarkProps } from './mark-props'

/**
 * Node's hexagon, drawn rather than set — it is a symbol, like
 * React's atom, so it goes unboxed for the same reason that one does.
 *
 * Point-up, which is the orientation the logo uses, and hollow, so it
 * sits at the same weight as the badges beside it instead of arriving
 * as a filled block.
 */
export function NodeMark({ size = 18, title = 'Node' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <path d="M12 2.2 21 7.1v9.8L12 21.8 3 16.9V7.1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}
