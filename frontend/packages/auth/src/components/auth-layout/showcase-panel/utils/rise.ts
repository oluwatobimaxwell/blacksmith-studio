/** Rises into place as it fades in; stays put for anyone who asked for less motion. */
export const rise = (isCurrent: boolean, distance: string, delayMs: number) => ({
  opacity: isCurrent ? 1 : 0,
  transform: isCurrent ? 'none' : `translateY(${distance})`,
  transition: `opacity 700ms ease ${isCurrent ? delayMs : 0}ms, transform 900ms cubic-bezier(0.2, 0.8, 0.2, 1) ${isCurrent ? delayMs : 0}ms`,
  '@media (prefers-reduced-motion: reduce)': { transform: 'none', transition: 'opacity 400ms ease' },
})
