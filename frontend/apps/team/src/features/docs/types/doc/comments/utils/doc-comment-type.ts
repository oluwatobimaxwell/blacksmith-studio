import type { RefObject } from 'react'
import { replaceInBlock, type useBlockEditor } from '@blacksmith/ui-kit'
import type { ArtifactCommentType } from '../../../../comments'
import { docChange } from './doc-change'

/** A doc's comments: started on selected text; a change shows in the text itself, and goes into its block, within
 *  the commented text, as one edit. */
export function docCommentType(
  editor: ReturnType<typeof useBlockEditor>,
  scrollRef: RefObject<HTMLElement | null>,
): ArtifactCommentType {
  return {
    howToComment: 'Select text and press Comment to ask for a change.',
    applyChange: (change, quote) => {
      const parsed = docChange(change)
      const view = scrollRef.current
      if (!parsed || !view) return false
      return replaceInBlock(editor, view, {
        blockId: parsed.block_id,
        quote,
        find: parsed.find,
        replace: parsed.replace,
      })
    },
  }
}
