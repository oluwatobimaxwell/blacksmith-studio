import type { MarkProps } from './mark-props'

/**
 * Java's monogram, in the badge Python and Django share.
 *
 * Not the steaming cup: at 18px monochrome the steam is a smudge, and
 * a badge that reads is worth more here than a picture that does not.
 */
export function JavaMark({ size = 18, title = 'Java' }: MarkProps) {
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
        jv
      </text>
    </svg>
  )
}
