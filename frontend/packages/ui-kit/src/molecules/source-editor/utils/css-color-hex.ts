let context: CanvasRenderingContext2D | null | undefined

/** A CSS colour as the `#rrggbb` or `#rrggbbaa` Monaco's themes take, by way of the browser's own parsing. */
export function cssColorHex(color: string): string {
  context ??= document.createElement('canvas').getContext('2d')
  if (!context) return color
  context.fillStyle = color
  const parsed = context.fillStyle
  if (parsed.startsWith('#')) return parsed
  const parts = parsed.match(/[\d.]+/g)?.map(Number) ?? []
  const [r = 0, g = 0, b = 0, a = 1] = parts
  const hex = (value: number) => Math.round(value).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}${a < 1 ? hex(a * 255) : ''}`
}
