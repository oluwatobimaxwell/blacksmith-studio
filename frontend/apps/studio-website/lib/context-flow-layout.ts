/** Where everything sits in the shared-context diagram, in its own units: the SVG scales them to its width. */
const MID = 217
const SOURCE = { x: 30, width: 190, height: 50, gap: 27 }
const sourceTops = Array.from({ length: 5 }, (_, index) => MID - 25 + (index - 2) * (SOURCE.height + SOURCE.gap))
const HUB = { x: 320, y: MID - 125, width: 250, height: 250 }
const MODEL = { x: 625, y: MID - 35, width: 150, height: 70 }
const CHECK = { x: 830, width: 150, height: 46 }
const checkTops = [MID - 108, MID - 23, MID + 62]
const LOOP_Y = 440

export const CONTEXT_LAYOUT = {
  width: 1010,
  height: 470,
  source: SOURCE,
  sourceTops,
  hub: HUB,
  model: MODEL,
  check: CHECK,
  checkTops,
  loopY: LOOP_Y,
  /** Each source into the hub's middle. */
  sourcePaths: sourceTops.map((top) => {
    const y = top + SOURCE.height / 2
    const from = SOURCE.x + SOURCE.width
    return `M${from} ${y}C${from + 55} ${y} ${HUB.x - 55} ${MID} ${HUB.x} ${MID}`
  }),
  hubToModel: `M${HUB.x + HUB.width} ${MID}H${MODEL.x}`,
  modelToChecks: `M${MODEL.x + MODEL.width} ${MID}C${MODEL.x + MODEL.width + 30} ${MID} ${CHECK.x - 30} ${checkTops[0]! + CHECK.height / 2} ${CHECK.x} ${checkTops[0]! + CHECK.height / 2}`,
  /** From one check down to the next. */
  checkPaths: [0, 1].map((index) => {
    const x = CHECK.x + CHECK.width / 2
    return `M${x} ${checkTops[index]! + CHECK.height}V${checkTops[index + 1]!}`
  }),
  /** From the review round the bottom and back up into the docs. */
  loop: `M${CHECK.x + CHECK.width / 2} ${checkTops[2]! + CHECK.height}V${LOOP_Y}H${SOURCE.x + SOURCE.width / 2}V${sourceTops[4]! + SOURCE.height}`,
}
