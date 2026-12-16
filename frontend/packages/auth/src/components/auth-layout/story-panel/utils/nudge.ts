/** Moves a button's icon a little toward where it goes, on hover. */
export function nudge(x: string) {
  return {
    '& svg': { transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)' },
    '&:hover svg': { transform: `translateX(${x})` },
  }
}
