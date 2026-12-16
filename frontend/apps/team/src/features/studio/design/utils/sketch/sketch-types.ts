export type SketchTool = 'box' | 'arrow' | 'pen' | 'text'

export interface SketchPoint {
  x: number
  y: number
}

/** One mark on a screenshot, in the screenshot's own pixels. */
export type SketchShape =
  | { id: string; kind: 'box'; color: string; x: number; y: number; w: number; h: number }
  | { id: string; kind: 'arrow'; color: string; from: SketchPoint; to: SketchPoint }
  | { id: string; kind: 'pen'; color: string; points: SketchPoint[] }
  | { id: string; kind: 'text'; color: string; at: SketchPoint; text: string }

/** A drawing as kept with a note: the screenshot's size and the marks on it, oldest first. */
export interface Sketch {
  width: number
  height: number
  shapes: SketchShape[]
}
