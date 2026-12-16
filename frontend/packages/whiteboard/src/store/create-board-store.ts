import { createStore } from 'zustand/vanilla'
import type { BoardDocument } from '../model/board-document'
import type { Viewport } from '../canvas/viewport'
import { agentActions } from './agent-actions'
import { boardArrived } from './board-arrived'
import { NO_AGENT } from './agent-state'
import { definitionOf } from '../registry/element-registry'
import { EMPTY_HISTORY, stepBack, stepForward, stepped } from './board-history'
import type { BoardStore } from './board-state'
import { withElements } from './with-elements'
import { wordsKept } from './words-kept'
import { withoutElements } from './without-elements'

/** Where a board opens when nothing says otherwise: its origin, at full size. */
const START_VIEW: Viewport = { x: 0, y: 0, zoom: 1 }

/** A store for one open board: the board, its history, what is selected and the tool in hand. `changed` hears each
 *  step the board takes, to keep it; `openView` is where it opens, the board's origin at full size when not given. */
export function createBoardStore(
  initial: BoardDocument,
  changed?: (board: BoardDocument) => void,
  openView: Viewport = START_VIEW,
) {
  const store = createStore<BoardStore>()((set, get) => {
    /** The board after one kept step. */
    const keep = (board: BoardDocument) => {
      const { board: before, history } = get()
      set({ board, history: stepped(history, before), gestureStart: null })
      changed?.(board)
    }
    return {
      board: initial,
      history: EMPTY_HISTORY,
      gestureStart: null,
      selection: [],
      tool: 'select',
      editing: null,
      editingPart: null,
      draft: '',
      view: openView,
      screen: { width: 0, height: 0 },
      marquee: null,
      hovered: null,
      ...NO_AGENT,
      ...agentActions(set, get),
      setHovered: (hovered) => {
        if (get().hovered !== hovered) set({ hovered })
      },
      setView: (view) => set({ view }),
      setScreen: (screen) => set({ screen }),
      setMarquee: (marquee) => set({ marquee }),
      setTool: (tool) => {
        get().finishEditing()
        set({ tool })
      },
      select: (selection) => set({ selection }),
      takeBoard: (incoming) => {
        const { board, gestureStart } = get()
        set({ ...boardArrived(incoming, board, gestureStart), history: EMPTY_HISTORY })
      },
      startEditing: (id, part) => {
        get().finishEditing()
        const element = get().board.elements[id]
        const words = element && definitionOf(element.type)?.words
        if (!element || !words) return
        const editingPart = words.parts ? (part ?? words.parts.first(element)) : null
        set({ editing: id, editingPart, draft: words.get(element, editingPart ?? undefined) })
      },
      editNextPart: (back) => {
        const { editing, editingPart } = get()
        if (!editing || !editingPart) return
        get().finishEditing()
        const element = get().board.elements[editing]
        const next = element && definitionOf(element.type)?.words?.parts?.next(element, editingPart, back)
        if (next) get().startEditing(editing, next)
      },
      typeWords: (draft) => set({ draft }),
      finishEditing: () => {
        const { editing, editingPart, draft, board } = get()
        if (!editing) return
        set({ editing: null, editingPart: null, draft: '' })
        const kept = wordsKept(board, editing, draft, editingPart)
        if (kept && 'removed' in kept) get().remove([kept.removed])
        else if (kept) get().change([kept.changed])
      },
      startGesture: () => set({ gestureStart: get().board }),
      put: (elements) => set({ board: withElements(get().board, elements) }),
      endGesture: () => {
        const { gestureStart, board, history } = get()
        if (!gestureStart || gestureStart === board) return set({ gestureStart: null })
        set({ history: stepped(history, gestureStart), gestureStart: null })
        changed?.(board)
      },
      cancelGesture: () => {
        const { gestureStart } = get()
        if (gestureStart) set({ board: gestureStart, gestureStart: null })
      },
      change: (elements) => keep(withElements(get().board, elements)),
      add: (element) => keep(withElements(get().board, [element])),
      remove: (ids) => {
        keep(withoutElements(get().board, new Set(ids)))
        set({ selection: get().selection.filter((id) => !ids.includes(id)), hovered: null })
      },
      reorder: (order) => keep({ ...get().board, order }),
      undo: () => {
        const back = stepBack(get().history, get().board)
        if (!back) return
        set({ ...back, selection: [], editing: null, editingPart: null, draft: '' })
        changed?.(back.board)
      },
      redo: () => {
        const forward = stepForward(get().history, get().board)
        if (!forward) return
        set({ ...forward, selection: [], editing: null, editingPart: null, draft: '' })
        changed?.(forward.board)
      },
    }
  })
  return store
}

export type BoardStoreApi = ReturnType<typeof createBoardStore>
