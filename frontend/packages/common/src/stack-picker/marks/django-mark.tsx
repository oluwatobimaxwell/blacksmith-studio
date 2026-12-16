import type { MarkProps } from './mark-props'

/**
 * Django's own mark: `dj` in a rounded square.
 *
 * The letters are set rather than drawn as paths. Both wordmark
 * frameworks get the same badge, so the two rows of one dropdown read
 * as a pair rather than as a logo beside a shrug.
 */
export function DjangoMark({ size = 18, title = 'Django' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <rect x="1.75" y="1.75" width="20.5" height="20.5" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <text x="12" y="16.4" textAnchor="middle" fontSize="11" fontWeight="700" letterSpacing="-0.4" fill="currentColor">
        dj
      </text>
    </svg>
  )
}
