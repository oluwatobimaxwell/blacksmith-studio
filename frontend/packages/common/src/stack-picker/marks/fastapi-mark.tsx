import type { MarkProps } from './mark-props'

/** FastAPI's own mark: a lightning bolt in a circle. */
export function FastApiMark({ size = 18, title = 'FastAPI' }: MarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label={title}>
      <circle cx="12" cy="12" r="10.25" stroke="currentColor" strokeWidth="1.6" />
      <path d="M13.4 4.6 7.6 13.1h4.1l-1.1 6.3 5.8-8.5h-4.1l1.1-6.3Z" fill="currentColor" />
    </svg>
  )
}
