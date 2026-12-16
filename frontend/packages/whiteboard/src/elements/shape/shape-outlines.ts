/** How each kind of shape is drawn in a box of a size: its outline, and for some a line drawn over it, such as a
 *  cylinder's rim. */
export interface ShapeOutline {
  d: string
  over?: string
}

const rounded = (w: number, h: number, r: number) => {
  const c = Math.min(r, w / 2, h / 2)
  return `M${c},0 H${w - c} A${c},${c} 0 0 1 ${w},${c} V${h - c} A${c},${c} 0 0 1 ${w - c},${h} H${c} A${c},${c} 0 0 1 0,${h - c} V${c} A${c},${c} 0 0 1 ${c},0 Z`
}

const ellipse = (w: number, h: number) =>
  `M0,${h / 2} A${w / 2},${h / 2} 0 1 0 ${w},${h / 2} A${w / 2},${h / 2} 0 1 0 0,${h / 2} Z`

export const SHAPE_OUTLINES = {
  rect: (w: number, h: number): ShapeOutline => ({ d: rounded(w, h, 4) }),
  rounded: (w: number, h: number): ShapeOutline => ({ d: rounded(w, h, 14) }),
  pill: (w: number, h: number): ShapeOutline => ({ d: rounded(w, h, h / 2) }),
  ellipse: (w: number, h: number): ShapeOutline => ({ d: ellipse(w, h) }),
  circle: (w: number, h: number): ShapeOutline => ({ d: ellipse(w, h) }),
  diamond: (w: number, h: number): ShapeOutline => ({ d: `M${w / 2},0 L${w},${h / 2} L${w / 2},${h} L0,${h / 2} Z` }),
  hexagon: (w: number, h: number): ShapeOutline => {
    const cut = Math.min(w / 4, h / 2)
    return { d: `M${cut},0 H${w - cut} L${w},${h / 2} L${w - cut},${h} H${cut} L0,${h / 2} Z` }
  },
  parallelogram: (w: number, h: number): ShapeOutline => {
    const lean = Math.min(w / 5, h / 2)
    return { d: `M${lean},0 H${w} L${w - lean},${h} H0 Z` }
  },
  database: (w: number, h: number): ShapeOutline => {
    const rim = Math.min(h / 5, w / 4)
    return {
      d: `M0,${rim} A${w / 2},${rim} 0 0 1 ${w},${rim} V${h - rim} A${w / 2},${rim} 0 0 1 0,${h - rim} Z`,
      over: `M0,${rim} A${w / 2},${rim} 0 0 0 ${w},${rim}`,
    }
  },
  document: (w: number, h: number): ShapeOutline => {
    const wave = Math.min(h / 8, 12)
    return {
      d: `M0,0 H${w} V${h - wave} Q${w * 0.75},${h - 3 * wave} ${w / 2},${h - wave} Q${w / 4},${h + wave} 0,${h - wave} Z`,
    }
  },
  cloud: (w: number, h: number): ShapeOutline => ({
    d:
      `M${w * 0.25},${h * 0.92} A${w * 0.2},${h * 0.24} 0 0 1 ${w * 0.14},${h * 0.5} ` +
      `A${w * 0.2},${h * 0.26} 0 0 1 ${w * 0.38},${h * 0.2} A${w * 0.22},${h * 0.3} 0 0 1 ${w * 0.76},${h * 0.3} ` +
      `A${w * 0.18},${h * 0.26} 0 0 1 ${w * 0.8},${h * 0.92} Z`,
  }),
  person: (w: number, h: number): ShapeOutline => {
    const head = Math.min(w, h) * 0.2
    const shoulders = h * 0.42
    return {
      d:
        `M${w / 2 - head},${head} A${head},${head} 0 1 0 ${w / 2 + head},${head} A${head},${head} 0 1 0 ${w / 2 - head},${head} Z ` +
        `M0,${h} V${h - (h - shoulders) / 2} A${w / 2},${(h - shoulders) / 2} 0 0 1 ${w},${h - (h - shoulders) / 2} V${h} Z`,
    }
  },
} as const

export type ShapeKind = keyof typeof SHAPE_OUTLINES

export const SHAPE_KINDS = Object.keys(SHAPE_OUTLINES) as ShapeKind[]

/** The room a kind leaves for words inside its box: the corners of a diamond or an ellipse take some of it. */
export const WORDS_ROOM: Partial<Record<ShapeKind, number>> = {
  diamond: 0.66,
  ellipse: 0.7,
  circle: 0.7,
  hexagon: 0.8,
  cloud: 0.6,
  person: 0.5,
}

/** The size a new shape of a kind is made at, when it is not the usual 200 by 100. */
const KIND_SIZES: Partial<Record<ShapeKind, { w: number; h: number }>> = {
  circle: { w: 120, h: 120 },
  cloud: { w: 220, h: 140 },
  person: { w: 90, h: 120 },
  document: { w: 180, h: 120 },
}

/** The size a new shape of a kind is made at. */
export function kindSize(kind: ShapeKind): { w: number; h: number } {
  return KIND_SIZES[kind] ?? { w: 200, h: 100 }
}

/** A kind's outline drawn to fit in a square of a side, in its own proportions, for icons; never flatter than half. */
export function fittedOutline(kind: ShapeKind, side: number): { outline: ShapeOutline; w: number; h: number } {
  const size = kindSize(kind)
  const scale = side / Math.max(size.w, size.h)
  const [w, h] = [size.w * scale, Math.max(size.h * scale, side * 0.55)]
  return { outline: SHAPE_OUTLINES[kind](w, h), w, h }
}

/** The kind a name stands for: a rounded box for one the board does not know. */
export function shapeKindOf(name: string | undefined): ShapeKind {
  return name && name in SHAPE_OUTLINES ? (name as ShapeKind) : 'rounded'
}
