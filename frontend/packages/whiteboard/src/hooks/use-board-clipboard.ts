import { fromTextField } from '../editing/from-text-field'
import type { ClipboardEvent } from 'react'
import { clipboardText, fromClipboard } from '../clipboard/board-clipboard'
import { pasteOffset } from '../clipboard/paste-offset'
import { useBoardApi } from '../store/board-store-context'
import { selfContained } from '../store/self-contained'
import { useElementActions } from './use-element-actions'

/** Copying, cutting and pasting elements, between boards too: what is pasted lands in the middle of the view. Pasting
 *  anything else is left to `otherwise`, as pictures are. Nothing is taken while words are being typed, on the board
 *  or in a text field around it. */
export function useBoardClipboard(otherwise: (event: ClipboardEvent) => void) {
  const store = useBoardApi()
  const actions = useElementActions()
  const copy = (event: ClipboardEvent) => {
    if (fromTextField(event.target)) return false
    const state = store.getState()
    const elements = actions.copied()
    if (!elements.length) return false
    event.preventDefault()
    event.clipboardData.setData('text/plain', clipboardText(selfContained(elements, state.board)))
    return true
  }
  return {
    onCopy: (event: ClipboardEvent) => void copy(event),
    onCut: (event: ClipboardEvent) => {
      if (copy(event)) actions.remove()
    },
    onPaste: (event: ClipboardEvent) => {
      if (fromTextField(event.target)) return
      const state = store.getState()
      const elements = fromClipboard(event.clipboardData.getData('text/plain'))
      if (!elements?.length) return otherwise(event)
      event.preventDefault()
      const { dx, dy } = pasteOffset(elements, state.view, state.screen)
      actions.paste(elements, dx, dy)
    },
  }
}
