const STEP = { top: 150, width: 152, height: 60, gap: 34 }
const xs = [0, 1, 2, 3, 4].map((index) => 24 + index * (STEP.width + STEP.gap))
const middleY = STEP.top + STEP.height / 2
const centre = (index: number) => xs[index]! + STEP.width / 2
const BACKEND = { x: 470, y: 30, width: 200, height: 56 }
const backendBottom = BACKEND.y + BACKEND.height

/** Where the archive stream diagram's boxes sit, in its own units: the SVG scales them to its width. */
export const ARCHIVE_STREAM_LAYOUT = {
  width: 920,
  height: 252,
  xs,
  top: STEP.top,
  stepWidth: STEP.width,
  stepHeight: STEP.height,
  backend: BACKEND,
  /** The stream, from each step to the next. */
  flow: [0, 1, 2, 3].map((index) => `M${xs[index]! + STEP.width} ${middleY}H${xs[index + 1]}`),
  /** The backend hands the seal its key and the upload its link. */
  toSeal: `M${BACKEND.x + 40} ${backendBottom}L${centre(3)} ${STEP.top}`,
  toBucket: `M${BACKEND.x + BACKEND.width} ${BACKEND.y + BACKEND.height / 2}C${centre(4)} ${BACKEND.y + BACKEND.height / 2} ${centre(4)} ${BACKEND.y + BACKEND.height / 2} ${centre(4)} ${STEP.top}`,
  keyLabel: { x: BACKEND.x - 70, y: 114 },
  linkLabel: { x: centre(4) - 14, y: 100 },
  serverBand: { x: 12, y: STEP.top - 16, width: xs[3]! + STEP.width, height: STEP.height + 58 },
  serverLabelY: STEP.top + STEP.height + 30,
}
