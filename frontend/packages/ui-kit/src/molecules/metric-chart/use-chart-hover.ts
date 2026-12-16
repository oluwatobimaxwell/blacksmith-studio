import { useState, type MouseEvent } from 'react'

/** The step under the pointer on a chart `count` steps wide, or null while the pointer is away. */
export function useChartHover(count: number) {
  const [index, setIndex] = useState<number | null>(null)
  return {
    index,
    onMouseMove: (event: MouseEvent<HTMLElement>) => {
      const box = event.currentTarget.getBoundingClientRect()
      const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
      setIndex(count <= 1 ? 0 : Math.round(share * (count - 1)))
    },
    onMouseLeave: () => setIndex(null),
  }
}
