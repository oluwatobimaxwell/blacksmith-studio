/** Where the keys diagram's boxes sit, in its own units: the SVG scales them to its width. */
const ROW = { top: 52, height: 56, step: 82 }
const rowTops = [0, 1, 2, 3].map((index) => ROW.top + index * ROW.step)
const rowMids = rowTops.map((top) => top + ROW.height / 2)
const MACHINE = { x: 24, y: ROW.top, width: 186, height: rowTops[3]! + ROW.height - ROW.top }
const GATE = { x: 292, width: 214 }
const SERVICE = { x: 588, width: 188 }

export const KEY_GATES_LAYOUT = {
  width: 800,
  height: 410,
  rowHeight: ROW.height,
  rowTops,
  machine: MACHINE,
  gate: GATE,
  service: SERVICE,
  labelY: ROW.top - 16,
  legendY: 396,
  /** From the machine to each gate, carrying no key. */
  inPaths: rowMids.map((y) => `M${MACHINE.x + MACHINE.width} ${y}H${GATE.x}`),
  /** From each gate to its service, the key added. */
  outPaths: rowMids.map((y) => `M${GATE.x + GATE.width} ${y}H${SERVICE.x}`),
}
