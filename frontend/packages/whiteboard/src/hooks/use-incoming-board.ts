import { useEffect, useRef } from 'react'
import type { AgentActivity } from '../agent/agent-activity'
import { sameActivity } from '../agent/same-activity'
import type { BoardDocument } from '../model/board-document'
import type { BoardStoreApi } from '../store/create-board-store'

/** The board and the agent's activity as they come from where the board is kept, taken in one step in order: the agent
 *  starting or claiming anew, then a board that is not the store's own (the agent's write while it works, or in the
 *  same update as it ends), then the agent ending. */
export function useIncomingBoard(store: BoardStoreApi, board: BoardDocument, agent: AgentActivity | null | undefined) {
  const working = useRef(false)
  useEffect(() => {
    const state = store.getState()
    if (agent && !state.agent) state.agentStarts(agent)
    else if (agent && !sameActivity(state.agent, agent)) state.agentClaims(agent)
    if (board !== store.getState().board) {
      if (agent || working.current) store.getState().agentWrites(board)
      else store.getState().takeBoard(board)
    }
    if (!agent && working.current) store.getState().agentEnds()
    working.current = !!agent
  }, [board, agent, store])
}
