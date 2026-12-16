import { useCallback, useEffect, useState, type RefObject } from 'react'
import { CommentHighlight, clearHighlight, paintHighlight } from './utils/comment-highlight'
import type { AnyBlockEditor } from './types'
import { offsetInView } from './utils/doc-map-scroll'

/** The text a comment is being written about, and how far down the scrolling view it sits. */
export interface BlockCommentTarget {
  blockId: string
  quote: string
  top: number
}

/** Commenting on selected text: starting one keeps the text highlighted and says where it sits in the view (given as
 *  `scrollRef`), for the comment's card to sit level with it; closing it lets the text go. */
export function useBlockComment(editor: AnyBlockEditor, scrollRef: RefObject<HTMLElement | null>) {
  const [target, setTarget] = useState<BlockCommentTarget | null>(null)

  useEffect(() => () => clearHighlight(CommentHighlight.draft), [])

  const start = useCallback(() => {
    const view = scrollRef.current
    const selection = window.getSelection()
    const quote = editor.getSelectedText().trim()
    if (!view || !selection || selection.rangeCount === 0 || !quote) return
    const range = selection.getRangeAt(0).cloneRange()
    const blockId = editor.getSelection()?.blocks[0]?.id ?? editor.getTextCursorPosition().block.id
    paintHighlight(CommentHighlight.draft, [range])
    setTarget({ blockId, quote, top: offsetInView(view, range) })
  }, [editor, scrollRef])

  const close = useCallback(() => {
    clearHighlight(CommentHighlight.draft)
    setTarget(null)
  }, [])

  return { target, start, close }
}
