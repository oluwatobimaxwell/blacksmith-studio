/** The sizes words come in, by name, in pixels at full zoom. */
export const TEXT_SIZES = { small: 14, body: 16, large: 28, title: 48, huge: 96 } as const

export type TextSize = keyof typeof TEXT_SIZES

/** A size given by name or as a number, else body. */
export const pixelsOf = (size: unknown) =>
  typeof size === 'number' ? size : (TEXT_SIZES[size as TextSize] ?? TEXT_SIZES.body)

/** Line height for words, as a share of their size. */
export const LINE_HEIGHT = 1.35
