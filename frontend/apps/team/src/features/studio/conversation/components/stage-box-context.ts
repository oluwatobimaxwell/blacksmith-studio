import { createContext, useContext } from 'react'

/** The lines of the chat the stage box over the composer stands for: its agent's part and the move that asked it. */
export interface StageBoxLines {
  itemId: string
  /** The move's own id; '' when the chat has not shown it. */
  moveId: string
}

export const StageBoxContext = createContext<StageBoxLines | null>(null)

/** The lines the stage box stands for, or null with no box over the composer. */
export function useStageBox(): StageBoxLines | null {
  return useContext(StageBoxContext)
}
