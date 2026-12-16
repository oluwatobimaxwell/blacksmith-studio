import { createContext, useContext } from 'react'
import { useStore } from 'zustand'
import type { BoardStore } from './board-state'
import type { BoardStoreApi } from './create-board-store'

export const BoardStoreContext = createContext<BoardStoreApi | null>(null)

/** The open board's store, for actions and reads outside render. */
export function useBoardApi(): BoardStoreApi {
  const store = useContext(BoardStoreContext)
  if (!store) throw new Error('useBoardApi needs a board around it')
  return store
}

/** One slice of the open board, re-rendering only when that slice changes. */
export const useBoard = <T,>(pick: (state: BoardStore) => T): T => useStore(useBoardApi(), pick)
