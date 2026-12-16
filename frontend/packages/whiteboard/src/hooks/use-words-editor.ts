import { useCallback } from 'react'
import type { WordsLayout, WordsLook } from '../registry/element-definition'
import { wordsBoxOf } from '../registry/element-geometry'
import { definitionOf } from '../registry/element-registry'
import { toScreen } from '../canvas/viewport'
import { PAGE_INK } from '../elements/shared/board-colours'
import { pixelsOf } from '../elements/shared/text-sizes'
import { useBoard, useBoardApi } from '../store/board-store-context'

/** Words sit centred with some room, in the page's ink, unless their type says otherwise. */
const DEFAULT_LAYOUT: WordsLayout = { align: 'center', inset: 12 }
const DEFAULT_LOOK: WordsLook = { ink: PAGE_INK }

/** The words being typed into an element: where and how they show on the screen, so typing looks as they will, the
 *  words so far, and ending the typing, which the store keeps as one step. */
export function useWordsEditor() {
  const store = useBoardApi()
  const element = useBoard((state) => (state.editing ? state.board.elements[state.editing] : undefined))
  const part = useBoard((state) => state.editingPart)
  const text = useBoard((state) => state.draft)
  const view = useBoard((state) => state.view)
  const board = useBoard((state) => state.board)
  const words = element && definitionOf(element.type)?.words
  const box = element && wordsBoxOf(element, board, part)
  const layout = words?.layout ?? DEFAULT_LAYOUT
  const look = (element && words?.look?.(element, part ?? undefined)) ?? DEFAULT_LOOK
  const at = box && toScreen(view, box)
  const finish = useCallback(() => store.getState().finishEditing(), [store])
  return {
    element,
    part,
    screenBox: at && box ? { ...at, w: box.w * view.zoom, h: box.h * view.zoom } : null,
    fontSize: (look.size ?? pixelsOf(element?.size)) * view.zoom,
    look,
    isTop: !!layout.top,
    align: (element?.textAlign as WordsLayout['align'] | undefined) ?? layout.align,
    inset: layout.inset * view.zoom,
    text,
    type: (value: string) => store.getState().typeWords(value),
    finish,
    /** Whether Tab moves on to another part of the words rather than leaving them. */
    hasParts: !!part,
    next: (back: boolean) => store.getState().editNextPart(back),
  }
}
