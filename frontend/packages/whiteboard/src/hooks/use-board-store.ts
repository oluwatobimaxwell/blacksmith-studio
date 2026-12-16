import { useEffect, useRef, useState } from 'react'
import type { BoardDocument } from '../model/board-document'
import type { Viewport } from '../canvas/viewport'
import { createBoardStore } from '../store/create-board-store'

/** The open board's store, made once and opened at `view`; each step it takes is handed to `onChange`, the latest one
 *  given. */
export function useBoardStore(board: BoardDocument, onChange?: (board: BoardDocument) => void, view?: Viewport) {
  const changed = useRef(onChange)
  useEffect(() => {
    changed.current = onChange
  }, [onChange])
  const [store] = useState(() => createBoardStore(board, (next) => changed.current?.(next), view))
  return store
}
