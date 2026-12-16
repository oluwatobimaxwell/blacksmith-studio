/** A colour token as the CSS variable Chakra writes for it, for places that take raw CSS: gradients, shadows,
 *  `color-mix`. Every dot becomes a dash: `warning.soft` is `--chakra-colors-warning-soft`. */
export function tokenVar(token: string): string {
  return `var(--chakra-colors-${token.replace(/\./g, '-')})`
}

/** A colour token at `percent` of its strength, mixed with transparent. */
export function tokenAt(token: string, percent: number): string {
  return `color-mix(in srgb, ${tokenVar(token)} ${percent}%, transparent)`
}
