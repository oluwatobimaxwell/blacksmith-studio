/** A stripe of colour down a log row's left edge, from a colour token; none for none. */
export function edgeShadow(color?: string): string | undefined {
  return color ? `inset 2px 0 0 var(--chakra-colors-${color.replace('.', '-')})` : undefined
}
