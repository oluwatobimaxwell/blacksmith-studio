import { blockElement } from './doc-map-scroll'
import { textRangeIn } from './text-range'
import type { AnyBlockEditor } from '../types'

interface BlockChange {
  blockId: string
  /** The passage the change is in; `find` is looked for inside it alone. */
  quote: string
  find: string
  replace: string
}

/** Replaces `find`, inside `quote` in a block, with `replace`, as one edit that undo takes back. False when the block
 *  or the text is no longer there. */
export function replaceInBlock(
  editor: AnyBlockEditor,
  view: HTMLElement,
  { blockId, quote, find, replace }: BlockChange,
) {
  const block = blockElement(view, blockId)
  const range = block && textRangeIn(block, find, quote)
  if (!range) return false
  const pm = editor.prosemirrorView
  const from = pm.posAtDOM(range.startContainer, range.startOffset)
  const to = pm.posAtDOM(range.endContainer, range.endOffset)
  editor.transact((tr) => (replace ? tr.insertText(replace, from, to) : tr.delete(from, to)))
  return true
}
