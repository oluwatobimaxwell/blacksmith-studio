import { useState, type MouseEvent } from 'react'
import { elementAt } from '../selection/hit-test'
import { toBoard } from '../canvas/viewport'
import { useBoardApi } from '../store/board-store-context'
import { useElementActions } from './use-element-actions'

/** The board's right-click menu: where it opened, and what it offers for what was clicked, chosen first if it was
 *  not already. */
export function useContextMenu() {
  const store = useBoardApi()
  const actions = useElementActions()
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const [locked, setLocked] = useState(false)

  const open = (event: MouseEvent<HTMLElement>) => {
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const state = store.getState()
    const id = elementAt(state.board, toBoard(state.view, screen))
    if (!id) return setAt(null)
    if (!state.selection.includes(id)) state.select([id])
    setLocked(store.getState().selection.every((each) => store.getState().board.elements[each]?.locked))
    setAt(screen)
  }
  const items = [
    { label: 'Duplicate', command: '⌘D', onClick: actions.duplicate },
    { label: locked ? 'Unlock' : 'Lock', onClick: actions.toggleLock },
    { divider: true as const },
    { label: 'Bring to front', onClick: actions.bringToFront },
    { label: 'Send to back', onClick: actions.sendToBack },
    { divider: true as const },
    { label: 'Delete', command: '⌫', isDanger: true, onClick: actions.remove },
  ]
  return { at, items, open, close: () => setAt(null) }
}
