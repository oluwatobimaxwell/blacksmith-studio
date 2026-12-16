interface Placed {
  key: string
  top: number
}

/** Each card's top: level with what it is about, unless a card above reaches further down, then just below it. The
 *  active card (`activeKey`) always sits level with its text: the cards above it move up out of its way. */
export function stackTops(items: Placed[], heights: Map<string, number>, gap: number, activeKey?: string | null) {
  const sorted = [...items].sort((a, b) => a.top - b.top)
  const at = activeKey ? sorted.findIndex((item) => item.key === activeKey) : -1
  const active = sorted[at]
  if (!active) return stackDown(sorted, heights, gap)
  const tops = stackDown(sorted.slice(at), heights, gap)
  let above = active.top - gap
  for (const item of sorted.slice(0, at).reverse()) {
    const top = Math.min(item.top, above - (heights.get(item.key) ?? 0))
    tops.set(item.key, top)
    above = top - gap
  }
  return tops
}

function stackDown(items: Placed[], heights: Map<string, number>, gap: number) {
  const tops = new Map<string, number>()
  let below = -Infinity
  for (const item of items) {
    const top = Math.max(item.top, below)
    tops.set(item.key, top)
    below = top + (heights.get(item.key) ?? 0) + gap
  }
  return tops
}
