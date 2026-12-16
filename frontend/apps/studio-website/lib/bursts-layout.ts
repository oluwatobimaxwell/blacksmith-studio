import { BURSTS, COLD_START_SHARE } from '@/data/diagrams/bursts'

const DAY = { x: 210, width: 620 }
const LANE = { top: 70, step: 58, height: 26 }

const at = (share: number) => DAY.x + share * DAY.width

/** Where the bursts diagram's lanes and stretches sit, in its own units: the SVG scales them to its width. */
export const BURSTS_LAYOUT = {
  width: 860,
  height: 262,
  day: DAY,
  labelX: 24,
  laneTops: [0, 1, 2].map((index) => LANE.top + index * LANE.step),
  laneHeight: LANE.height,
  burstLabelY: LANE.top - 14,
  legendY: 250,
  work: BURSTS.map((burst) => ({ x: at(burst.from), width: at(burst.to) - at(burst.from), label: burst.label })),
  cold: BURSTS.map((burst) => ({ x: at(burst.from - COLD_START_SHARE), width: COLD_START_SHARE * DAY.width })),
  /** A resume takes about a second: a hairline before each stretch. */
  resume: BURSTS.map((burst) => ({ x: at(burst.from) - 5, width: 3 })),
}
