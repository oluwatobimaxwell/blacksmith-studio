import type { BoardElement } from '../model/board-element'
import { carriedIds } from '../tools/carried-ids'
import { copiedElements } from './copied-elements'
import type { BoardStoreApi } from './create-board-store'
import { movedBy } from './moved-by'
import { selfContained } from './self-contained'
import { toBack, toFront } from './order-moves'

/** How far a copy lands from what it copies. */
const NUDGE = 24

/** What can be done to the selected elements, the one set the bar, the menu and the keys all use. */
export function elementActions(store: BoardStoreApi) {
  const selected = () => {
    const { board, selection } = store.getState()
    return selection.map((id) => board.elements[id]).filter((element): element is BoardElement => !!element)
  }
  const unlocked = () => selected().filter((element) => !element.locked)
  const copied = () => {
    const { board, selection } = store.getState()
    return carriedIds(board, selection)
      .map((id) => board.elements[id])
      .filter((element): element is BoardElement => !!element)
  }
  const paste = (elements: readonly BoardElement[], dx: number, dy: number) => {
    const state = store.getState()
    const copies = copiedElements(selfContained(elements, state.board), state.board, dx, dy)
    state.change(copies)
    state.select(copies.map((copy) => copy.id))
  }
  return {
    /** Each selected element changed by `edit`, as one step. */
    update: (edit: (element: BoardElement) => BoardElement) => store.getState().change(unlocked().map(edit)),
    remove: () => store.getState().remove(unlocked().map((element) => element.id)),
    /** What is selected, and what it carries, as elements to copy. */
    copied,
    /** Copies of elements put on the board, moved by a distance, as one step, and chosen. */
    paste,
    duplicate: () => paste(copied(), NUDGE, NUDGE),
    /** What is selected moved by a distance, with what it carries, as one step. */
    nudge: (dx: number, dy: number) => {
      const state = store.getState()
      state.change(movedBy(state.board, state.selection, dx, dy))
    },
    selectAll: () => store.getState().select([...store.getState().board.order]),
    toggleLock: () => {
      const elements = selected()
      const locking = elements.some((element) => !element.locked)
      store.getState().change(elements.map((element) => ({ ...element, locked: locking })))
    },
    bringToFront: () => store.getState().reorder(toFront(store.getState().board.order, store.getState().selection)),
    sendToBack: () => store.getState().reorder(toBack(store.getState().board.order, store.getState().selection)),
  }
}

export type ElementActions = ReturnType<typeof elementActions>
