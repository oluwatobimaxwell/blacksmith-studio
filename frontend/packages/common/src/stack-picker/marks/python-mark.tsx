import type { MarkProps } from './mark-props'

/**
 * Python's monogram, in the badge Django and Express already share.
 *
 * Not the two snakes: they are two interlocking bodies with an eye
 * each, and at 18px monochrome that is a smudge. A badge that reads
 * is worth more here than a silhouette that does not.
 */
export function PythonMark({ size = 18, title = 'Python' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <rect x="1.75" y="1.75" width="20.5" height="20.5" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <text
        x="12"
        y="16.2"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="-0.4"
        fill="currentColor"
      >
        py
      </text>
    </svg>
  )
}
