import type { MarkProps } from './mark-props'

/**
 * Vue's two nested chevrons, drawn rather than set, in outline like
 * React's atom beside it.
 */
export function VueMark({ size = 18, title = 'Vue' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <path
        d="M1.5 3.5h4.2L12 14.3l6.3-10.8h4.2L12 21.5 1.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M6.6 3.5h3.3L12 7.2l2.1-3.7h3.3L12 12.8 6.6 3.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
