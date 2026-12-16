/** A point on a metric chart; `null` where nothing was measured, which leaves a gap. */
export interface MetricChartPoint {
  at: string
  value: number | null
}

/** Where step `index` of `count` sits across the chart, 0 to 100. */
export function chartX(index: number, count: number): number {
  return count <= 1 ? 50 : (index / (count - 1)) * 100
}

/** Where `value` sits up the chart, 0 at the top to 100 at the bottom. */
export function chartY(value: number, max: number): number {
  return 100 - (Math.min(value, max) / max) * 100
}

/** The line and the area under it, in a 100 by 100 box, broken where a point has no value. A lone point between gaps
 *  is drawn as a short flat run so it still shows. */
export function chartPaths(points: readonly MetricChartPoint[], max: number): { line: string; area: string } {
  const runs: { x: number; y: number }[][] = []
  let run: { x: number; y: number }[] = []
  points.forEach((point, index) => {
    if (point.value === null) {
      if (run.length) runs.push(run)
      run = []
      return
    }
    run.push({ x: chartX(index, points.length), y: chartY(point.value, max) })
  })
  if (run.length) runs.push(run)

  const half = points.length > 1 ? 50 / (points.length - 1) : 0
  const widened = runs.map(([only, ...rest]) =>
    only && rest.length === 0
      ? [
          { x: Math.max(0, only.x - half), y: only.y },
          { x: Math.min(100, only.x + half), y: only.y },
        ]
      : [only!, ...rest],
  )
  const line = widened.map((each) => each.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join('')).join('')
  const area = widened
    .map((each) => `M${each[0]!.x},100${each.map((p) => `L${p.x},${p.y}`).join('')}L${each[each.length - 1]!.x},100Z`)
    .join('')
  return { line, area }
}

/** The top of the chart: `max` when given, else a little over the highest value, never 0. */
export function chartMax(points: readonly MetricChartPoint[], max?: number): number {
  if (max !== undefined) return max
  const highest = Math.max(0, ...points.map((point) => point.value ?? 0))
  return highest > 0 ? Math.ceil(highest * 1.2) : 1
}
