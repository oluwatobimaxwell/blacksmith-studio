import { useEffect, useRef } from 'react'
import type { Viewport } from '../canvas/viewport'
import type { BoardStoreApi } from '../store/create-board-store'

/** Tells `onViewChange`, the latest one given, each time the board's view moves, for it to be kept. */
export function useViewReport(store: BoardStoreApi, onViewChange?: (view: Viewport) => void) {
  const report = useRef(onViewChange)
  useEffect(() => {
    report.current = onViewChange
  }, [onViewChange])
  useEffect(
    () =>
      store.subscribe((state, before) => {
        if (state.view !== before.view) report.current?.(state.view)
      }),
    [store],
  )
}
