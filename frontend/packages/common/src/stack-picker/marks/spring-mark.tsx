import type { MarkProps } from './mark-props'

/**
 * Spring's leaf, drawn rather than set: a symbol, like FastAPI's bolt,
 * so it goes in a circle the same way that one does. Hollow, with the
 * vein, so it holds the weight of the marks beside it.
 */
export function SpringMark({ size = 18, title = 'Spring Boot' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M7.2 16.8c-.9-4.6 2.4-9 9.6-9.6-.5 6.9-4.7 10.4-9.6 9.6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M7.2 16.8 13 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
