import type { ReactNode } from 'react'
import type { AgentActivity } from './agent/agent-activity'
import { NO_FILES, type BoardFiles } from './files/board-files'
import type { BoardHandle } from './handle/board-handle'
import { useBoardHandle } from './hooks/use-board-handle'
import { BoardFilesContext } from './files/board-files-context'
import { useBoardStore } from './hooks/use-board-store'
import { useIncomingBoard } from './hooks/use-incoming-board'
import { useViewReport } from './hooks/use-view-report'
import type { Viewport } from './canvas/viewport'
import type { BoardDocument } from './model/board-document'
import { BoardStoreContext } from './store/board-store-context'
import { WhiteboardSurface } from './whiteboard-surface'

interface Props {
  board: BoardDocument
  /** Each step the board takes, to keep it. */
  onChange?: (board: BoardDocument) => void
  /** An agent at work on the board, while it works; each board given meanwhile is one of its writes. */
  agent?: AgentActivity | null
  /** Where its pictures come from, and where new ones go. */
  files?: BoardFiles
  /** Given the board's handle once it is open, for what sits on top of it, such as comment pins. */
  onReady?: (handle: BoardHandle) => void
  /** Buttons for the end of the board's bar, such as commenting and asking the agent. */
  barEnd?: ReactNode
  /** Where it opens: where it was last left, for one. */
  view?: Viewport
  /** Each view it moves to, to keep where it was left. */
  onViewChange?: (view: Viewport) => void
  /** Stopping the agent at work on it, asked to confirm first; without it, Stop only stops following the agent. */
  onStopAgent?: () => void
}

/** A whiteboard, with its own store for the board it was opened with. */
export function Whiteboard({
  board,
  onChange,
  agent,
  files = NO_FILES,
  onReady,
  barEnd,
  view,
  onViewChange,
  onStopAgent,
}: Props) {
  const store = useBoardStore(board, onChange, view)
  useViewReport(store, onViewChange)
  useIncomingBoard(store, board, agent)
  useBoardHandle(store, onReady)
  return (
    <BoardStoreContext.Provider value={store}>
      <BoardFilesContext.Provider value={files}>
        <WhiteboardSurface barEnd={barEnd} onStopAgent={onStopAgent} />
      </BoardFilesContext.Provider>
    </BoardStoreContext.Provider>
  )
}
