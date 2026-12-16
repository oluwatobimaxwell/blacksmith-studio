type ModeValue = string | { default: string; _dark: string }
type Palette = Record<string, unknown>

export type ColorMode = 'light' | 'dark'

/** Follows `night.canvas`-style palette paths down to a literal. */
function resolveLiteral(value: string, palette: Palette): string {
  const [scale = '', step] = value.split('.')
  if (step === undefined) return value
  const ramp = palette[scale]
  if (ramp && typeof ramp === 'object') {
    const hit = (ramp as Record<string, unknown>)[step]
    if (typeof hit === 'string') return hit
  }
  return value
}

/** A semantic colour token's value in one mode, as the literal the
 *  browser paints: palette references followed, hexes as written. */
export function resolveColorToken(
  tokens: Record<string, ModeValue>,
  palette: Palette,
  name: string,
  mode: ColorMode,
): string {
  const entry = tokens[name]
  if (entry === undefined) throw new Error(`Unknown colour token: ${name}`)
  const value = typeof entry === 'string' ? entry : mode === 'dark' ? entry._dark : entry.default
  return resolveLiteral(value, palette)
}
