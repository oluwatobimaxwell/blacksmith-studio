/** How an edge is drawn: quiet, or in the accent while an action runs for its move or a ticket travels down it. */
export function edgeStroke(isLit: boolean) {
  return {
    stroke: isLit ? 'var(--chakra-colors-accent)' : 'var(--chakra-colors-border)',
    strokeWidth: isLit ? 2 : 1.5,
    transition: 'stroke 0.3s',
  }
}
