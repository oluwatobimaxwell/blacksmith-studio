import type { MarkProps } from './mark-props'

/**
 * React's atom, which is a symbol rather than a wordmark, so it is
 * drawn rather than set: a nucleus and three orbits at sixty degrees.
 * Unboxed for the same reason the other two are boxed.
 */
export function ReactMark({ size = 18, title = 'React' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      {[0, 60, 120].map((angle) => (
        <ellipse
          key={angle}
          cx="12"
          cy="12"
          rx="10"
          ry="3.9"
          stroke="currentColor"
          strokeWidth="1.3"
          transform={`rotate(${angle} 12 12)`}
        />
      ))}
    </svg>
  )
}
