import { useBlockNoteEditor, useEditorState } from '@blocknote/react'
import type { TextAlignment } from './utils/text-alignments'

/** The alignment of the selected blocks, and setting it on all of them; null where none of them can be aligned. */
export function useTextAlign() {
  const editor = useBlockNoteEditor()
  const blocks = useEditorState({
    editor,
    selector: ({ editor }) =>
      (editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block]).filter(
        (block) => 'textAlignment' in block.props,
      ),
  })
  if (!editor.isEditable || !blocks.length) return null
  return {
    current: (blocks[0]!.props as { textAlignment: TextAlignment }).textAlignment,
    set: (textAlignment: TextAlignment) => {
      editor.transact(() => blocks.forEach((block) => editor.updateBlock(block, { props: { textAlignment } })))
      editor.focus()
    },
  }
}
