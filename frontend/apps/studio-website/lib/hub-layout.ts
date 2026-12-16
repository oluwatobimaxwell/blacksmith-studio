import { HUB_INPUTS, HUB_OUTPUTS } from '@/data/diagrams/hub'
import { diagramCurve as curve } from './diagram-curve'

/** Where the self-host diagram's boxes sit, in its own units: the SVG scales them to its width. Each column is centred on
 *  the studio, however many boxes it holds. */
const SIDE = { width: 200, height: 46 }
const INPUT_STEP = 56
const OUTPUT_STEP = 104
const TOP = 34

/** The tops of a column of `count` boxes `step` apart, centred on `mid`. */
function columnTops(count: number, step: number, mid: number) {
  return Array.from({ length: count }, (_, index) => mid - SIDE.height / 2 + (index - (count - 1) / 2) * step)
}

const MID = TOP + ((HUB_INPUTS.length - 1) * INPUT_STEP + SIDE.height) / 2
const inputTops = columnTops(HUB_INPUTS.length, INPUT_STEP, MID)
const outputTops = columnTops(HUB_OUTPUTS.length, OUTPUT_STEP, MID)
const INPUTS_X = 24
const OUTPUTS_X = 576
const HUB = { x: 324, y: MID - 82, width: 152, height: 164 }

export const HUB_LAYOUT = {
  width: 800,
  height: inputTops[inputTops.length - 1]! + SIDE.height + 16,
  side: SIDE,
  inputsX: INPUTS_X,
  outputsX: OUTPUTS_X,
  inputTops,
  outputTops,
  hub: HUB,
  mid: MID,
  /** Both columns' headings, on one line above the taller column. */
  labelY: inputTops[0]! - 16,
  inputPaths: inputTops.map((top) => curve(INPUTS_X + SIDE.width, top + SIDE.height / 2, HUB.x, MID)),
  outputPaths: outputTops.map((top) => curve(HUB.x + HUB.width, MID, OUTPUTS_X, top + SIDE.height / 2)),
}
