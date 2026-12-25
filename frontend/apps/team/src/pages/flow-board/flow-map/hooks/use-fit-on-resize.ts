import { useEffect, useRef } from 'react'
import { useReactFlow, useStore } from '@xyflow/react'
import { FIT_SETTLE_MS, FIT_VIEW } from '../utils'

/** Fits the whole flow in again once the space it has settles at a new size: the page widened, the window resized, the
 *  studio panel opened beside it. The first size is left to the flow's own fitting as it opens. Inside a `ReactFlow`
 *  only. */
export function useFitOnResize() {
  const { fitView } = useReactFlow()
  const width = useStore((state) => state.width)
  const height = useStore((state) => state.height)
  const isFirst = useRef(true)
  useEffect(() => {
    if (width === 0 || height === 0) return undefined
    if (isFirst.current) {
      isFirst.current = false
      return undefined
    }
    const timer = window.setTimeout(() => void fitView(FIT_VIEW), FIT_SETTLE_MS)
    return () => window.clearTimeout(timer)
  }, [fitView, width, height])
}
