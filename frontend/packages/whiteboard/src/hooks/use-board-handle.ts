import { useEffect } from 'react'
import type { BoardHandle } from '../handle/board-handle'
import { createBoardHandle } from '../handle/create-board-handle'
import type { BoardStoreApi } from '../store/create-board-store'

/** Gives the open board's handle to whoever asked for it, once its store is made. */
export function useBoardHandle(store: BoardStoreApi, onReady?: (handle: BoardHandle) => void) {
  useEffect(() => {
    onReady?.(createBoardHandle(store))
  }, [store, onReady])
}
