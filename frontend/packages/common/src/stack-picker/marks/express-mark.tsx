import type { MarkProps } from './mark-props'

/**
 * Express has no symbol, only the wordmark, so this is its monogram
 * in the same badge Django gets. Matching them is the point: the two
 * sit in one dropdown as two answers to one question.
 */
export function ExpressMark({ size = 18, title = 'Express' }: MarkProps) {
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
        ex
      </text>
    </svg>
  )
}
