/** The colours an element can be named by, each the name of the kit scale it is drawn from. */
const NAMES = ['gray', 'blue', 'green', 'yellow', 'orange', 'pink', 'purple'] as const

export type BoardColour = (typeof NAMES)[number]

/** The board's colours by name, in menu order. */
export const BOARD_COLOUR_NAMES: readonly BoardColour[] = NAMES

/** One colour as drawn: a soft fill, a thin edge in the same hue, the words on it, and a stronger swatch for menus.
 *  A named colour's are CSS variables `BoardPalette` sets for light and dark; a custom one's mix it with the page, so
 *  they follow the mode too. */
export interface BoardTone {
  fill: string
  edge: string
  ink: string
  swatch: string
}

const tone = (name: BoardColour): BoardTone => ({
  fill: `var(--wb-${name}-fill)`,
  edge: `var(--wb-${name}-edge)`,
  ink: `var(--wb-${name}-ink)`,
  swatch: `var(--chakra-colors-${name}-400)`,
})

const BOARD_COLOURS = Object.fromEntries(NAMES.map((name) => [name, tone(name)])) as Record<BoardColour, BoardTone>

const scale = (name: BoardColour, step: number) => `var(--chakra-colors-${name}-${step})`
/** A colour mixed into another, `share` percent of it. */
export const mixed = (colour: string, share: number, under: string) =>
  `color-mix(in srgb, ${colour} ${share}%, ${under})`
/** The page under the board, for what sits on it unfilled: tables, labels. */
export const PAGE_GROUND = 'var(--chakra-colors-chakra-body-bg)'

/** The finest rule between parts, as in a table or round a label. */
export const HAIRLINE = 'var(--chakra-colors-border-subtle)'

/** The palette's variables: pale fills with deep ink in light mode, quiet tinted fills with light ink in dark. */
export function boardPaletteCss() {
  const light = NAMES.map(
    (name) =>
      `--wb-${name}-fill:${scale(name, 100)};--wb-${name}-edge:${mixed(scale(name, 400), 60, PAGE_GROUND)};--wb-${name}-ink:${scale(name, 900)};`,
  )
  const dark = NAMES.map(
    (name) =>
      `--wb-${name}-fill:${mixed(scale(name, 400), 24, PAGE_GROUND)};--wb-${name}-edge:${mixed(scale(name, 300), 45, PAGE_GROUND)};--wb-${name}-ink:${scale(name, 100)};`,
  )
  const words = (step: number) => NAMES.map((name) => `--wb-${name}-word:${scale(name, step)};`).join('')
  return `:root{${light.join('')}${words(600)}} .chakra-ui-dark,[data-theme=dark]{${dark.join('')}${words(300)}}`
}

/** Words with no box of their own take the page's ink, so they read in light and dark. */
export const PAGE_INK = 'var(--chakra-colors-chakra-body-text)'

/** Lines and quiet words between elements: the page's ink, softened. */
export const LINE_INK = mixed(PAGE_INK, 62, 'transparent')

/** Whether a colour is one of the board's by name. */
export const isNamedColour = (value: unknown): value is BoardColour => NAMES.includes(value as BoardColour)

/** Whether a colour is a custom one, as `#3b82f6`. */
export const isCustomColour = (value: unknown): value is `#${string}` =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

const customTone = (hex: string): BoardTone => ({
  fill: mixed(hex, 22, PAGE_GROUND),
  edge: mixed(hex, 60, PAGE_GROUND),
  ink: mixed(hex, 45, PAGE_INK),
  swatch: hex,
})

/** A fill of a set strength: the whole colour mixed into the page by `tint` percent, its edge a little deeper, and
 *  words dark or light by how light the fill comes out, in either mode. */
const tintedTone = (whole: string, tint: number): BoardTone => {
  const fill = mixed(whole, Math.min(100, Math.max(0, tint)), PAGE_GROUND)
  return {
    fill,
    edge: `oklch(from ${fill} calc(l - 0.12) c h)`,
    ink: `oklch(from ${fill} clamp(0.2, (0.66 - l) * 1000, 0.98) calc(c * 0.35) h)`,
    swatch: whole,
  }
}

/** How an element's colour is drawn: by name, a custom one, or gray when it has none the board knows; as the soft
 *  tint, or as strong as `tint` says. */
export function colourOf(value: unknown, tint?: number): BoardTone {
  const name = isNamedColour(value) ? value : 'gray'
  if (tint !== undefined) return tintedTone(isCustomColour(value) ? value : scale(name, 500), tint)
  return isCustomColour(value) ? customTone(value) : BOARD_COLOURS[name]
}

/** The ink words given a colour of their own are drawn in, readable in light and dark. */
export const wordInk = (value: string) =>
  isCustomColour(value) ? mixed(value, 80, PAGE_INK) : isNamedColour(value) ? `var(--wb-${value}-word)` : PAGE_INK
