import type { ComponentType } from 'react'
import type { BoardDocument } from '../model/board-document'
import type { BoardElement, ElementBase } from '../model/board-element'
import type { Point, Rect } from '../model/geometry'
import type { ElementActions } from '../store/element-actions'
import type { BoardStoreApi } from '../store/create-board-store'
import type { PointerInput, ToolGesture } from '../tools/tool'

/** What an element's view is given: the element, whether it is selected or its words are being edited, and which of
 *  its parts is being typed into, for a type whose words come in parts. */
export interface ElementViewProps<E extends ElementBase = BoardElement> {
  element: E
  isSelected: boolean
  isEditing: boolean
  editingPart?: string | null
}

/** The pieces of words an element has when it has more than one, as a table has a cell each: which one a point lands
 *  on, the one typed first, and the one after or before another, for Tab. */
export interface WordParts<E extends ElementBase = BoardElement> {
  at: (element: E, point: Point, board: BoardDocument) => string | null
  first: (element: E) => string
  next: (element: E, part: string, back: boolean) => string | null
}

/** A control the floating bar can show from the shared set in `chrome/controls`, by name. */
export type ControlName = 'textSize' | 'bold' | 'italic' | 'fill' | 'align' | 'lock' | 'delete'

/** What a control on the floating bar is given: the selected elements, and what can be done to them. */
export interface ControlProps {
  elements: readonly BoardElement[]
  actions: ElementActions
}

/** A control on the floating bar: one of the shared set by name, or a type's own. */
export type BarControl = ControlName | ComponentType<ControlProps>

/** How an element's words sit in their box, for typing them in place: lined up left or centred, and the room round
 *  them in board units. */
export interface WordsLayout {
  align: 'left' | 'center'
  inset: number
  /** From the top of the box, as plain words and notes; else centred up and down, as in a block. */
  top?: boolean
}

/** How an element's words look where they show, so typing them looks the same: their ink, whether they are always
 *  bold, as a table's header is, and their size in board units when not the element's own. */
export interface WordsLook {
  ink: string
  bold?: boolean
  size?: number
}

/** A point on an element that can be dragged, such as an arrow's end, and where it is. */
export interface ElementHandle {
  id: string
  at: Point
}

/** Everything the board knows about one type of element. Registering one makes the type drawable, selectable, movable
 *  and editable with the shared parts: nothing shared changes to add a type. `board` is given where an element's
 *  place can follow others, as an arrow follows what it joins. */
export interface ElementDefinition<E extends ElementBase = BoardElement> {
  type: string
  /** Its name in menus. */
  label: string
  /** A new one at a point, as a tool makes it with a click: of one of its `variants` when one is named. */
  create: (id: string, at: Point, variant?: string) => E
  /** The kinds a new one can be made as, chosen from a menu beside its tool, each drawn by `Icon`. */
  variants?: {
    list: readonly { name: string; label: string }[]
    Icon: ComponentType<{ variant: string }>
  }
  /** Made by dragging out, as an arrow is, rather than by a click. */
  draw?: (store: BoardStoreApi, input: PointerInput) => ToolGesture | null
  /** The box it takes on the board. */
  bounds: (element: E, board: BoardDocument) => Rect
  /** Whether a point on the board lands on it. Its box when left out. */
  hit?: (element: E, point: Point, board: BoardDocument) => boolean
  /** The elements that move along with it, as a group carries what it holds. */
  carries?: (element: E, board: BoardDocument) => string[]
  /** An area: new ones go behind everything on the board rather than in front, and arrows cross it freely. */
  behind?: boolean
  /** How it shows on the board map: a block when left out, an outline as an area does, or not at all as a line. */
  map?: 'outline' | 'none'
  /** It moved by a distance. Its `x` and `y` shift when left out. */
  move?: (element: E, dx: number, dy: number) => E
  /** It took a new box from its resize handles. Left out, it has none. */
  resize?: (element: E, box: Rect) => E
  /** Its own handles, in place of the box's, and what dragging one to a point makes of it. */
  handles?: {
    of: (element: E, board: BoardDocument) => ElementHandle[]
    drag: (element: E, handle: string, point: Point, board: BoardDocument) => E
  }
  /** Arrows can join it, at the middle of each side of its box. */
  connectable?: boolean
  /** It was copied along with others, each to a new id in `copies`: the ids it names made its copies' own. Left out,
   *  it names no others. */
  relink?: (element: E, copies: ReadonlyMap<string, string>, board: BoardDocument) => E
  /** Elements it follows were taken away: what it becomes, still on the board. */
  afterRemoved?: (element: E, removed: ReadonlySet<string>, board: BoardDocument) => E
  /** Its words, for types that have some to edit in place: the box they are typed in when not its own, and how they
   *  sit in it, centred with some room when not said. A type whose words come in `parts` is given the part each time.
   *  A type that is nothing but its words, as text is, says `onlyWords`: one left with none is taken away. */
  words?: {
    get: (element: E, part?: string) => string
    set: (element: E, text: string, part?: string) => E
    box?: (element: E, board: BoardDocument, part?: string) => Rect
    layout?: WordsLayout
    look?: (element: E, part?: string) => WordsLook
    parts?: WordParts<E>
    onlyWords?: boolean
  }
  View: ComponentType<ElementViewProps<E>>
  /** Drawing definitions its views share, such as a shadow, drawn once on the board. */
  Defs?: ComponentType
  /** The floating bar's controls for it, in order. When several types are selected, the bar shows those they share. */
  controls: readonly BarControl[]
}
