import type { TimeBar } from '@/data/diagrams/time-bars'

const ROW = { top: 52, step: 46, height: 22 }
const BAR = { x: 290, longest: 400 }

/** Where a time diagram's bars sit, in its own units: each as long as its time, against the longest. */
export function timeBarsLayout(bars: TimeBar[]) {
  const longest = Math.max(...bars.map((bar) => bar.seconds))
  return {
    width: 800,
    height: ROW.top + bars.length * ROW.step,
    labelX: 24,
    labelY: ROW.top - 22,
    barX: BAR.x,
    track: BAR.longest,
    barHeight: ROW.height,
    rows: bars.map((bar, index) => ({
      y: ROW.top + index * ROW.step,
      length: (bar.seconds / longest) * BAR.longest,
    })),
  }
}
