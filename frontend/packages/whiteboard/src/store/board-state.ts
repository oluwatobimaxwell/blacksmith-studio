import type { BoardDocument } from '../model/board-document'
import type { SomeElement } from '../model/board-element'
import type { Rect } from '../model/geometry'
import type { Viewport } from '../canvas/viewport'
import type { AgentActions, AgentState } from './agent-state'
import type { BoardHistory } from './board-history'

/** What a hand is doing on the board: choosing and moving, moving the view, or making one type of element. */
export type ToolName = 'select' | 'hand' | `make:${string}`

interface BoardState {
  board: BoardDocument
  history: BoardHistory
  /** The board as it was when a gesture began, kept until the gesture ends as one step. */
  gestureStart: BoardDocument | null
  selection: string[]
  tool: ToolName
  /** The element whose words are being typed, the part of them for a type whose words come in parts, and the words as
   *  typed so far. */
  editing: string | null
  editingPart: string | null
  draft: string
  view: Viewport
  /** How big the board is on the screen, in pixels. */
  screen: { width: number; height: number }
  /** The box being dragged out to choose what lies in it. */
  marquee: Rect | null
  /** The element under the pointer, which shows the dots arrows join it by. */
  hovered: string | null
}

interface BoardActions {
  setTool: (tool: ToolName) => void
  select: (ids: string[]) => void
  /** Typing an element's words starts, from the words it has: in the part given, or its first, for a type whose words
   *  come in parts. */
  startEditing: (id: string, part?: string | null) => void
  /** Typing moves on to the next part of the element's words, or back to the one before: what was typed is kept. */
  editNextPart: (back: boolean) => void
  typeWords: (text: string) => void
  /** Typing ends: the words typed are kept as one step, and an element left with none is taken away. Anything that
   *  leaves the words (a click away, another tool, Escape) ends it this way, so typed words are never lost. */
  finishEditing: () => void
  setView: (view: Viewport) => void
  setScreen: (screen: { width: number; height: number }) => void
  setMarquee: (marquee: Rect | null) => void
  setHovered: (id: string | null) => void
  /** A gesture starts: what follows until `endGesture` is undone in one step. */
  startGesture: () => void
  /** Elements as they are mid-gesture, new ones put in front: drawn at once, kept as a step when the gesture ends. */
  put: (elements: readonly SomeElement[]) => void
  endGesture: () => void
  /** The gesture comes to nothing: the board goes back to how it was when it began. */
  cancelGesture: () => void
  /** One change, kept as its own step. */
  change: (elements: readonly SomeElement[]) => void
  add: (element: SomeElement) => void
  remove: (ids: readonly string[]) => void
  reorder: (order: string[]) => void
  /** A board kept elsewhere arrives, not by an agent at work: shown at once, a gesture in hand kept on top of it.
   *  Undo starts again from it, so it cannot step back past what arrived. */
  takeBoard: (board: BoardDocument) => void
  undo: () => void
  redo: () => void
}

export type BoardStore = BoardState & BoardActions & AgentState & AgentActions
