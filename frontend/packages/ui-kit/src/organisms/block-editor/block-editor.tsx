import { useCallback, type CSSProperties } from 'react'
import { useColorMode } from '@chakra-ui/react'
import type { BlockNoteEditor } from '@blocknote/core'
import { components } from '@blocknote/ariakit'
import { BlockNoteViewRaw, ComponentsContext, FormattingToolbarController } from '@blocknote/react'
import '@blocknote/react/style.css'
import './block-editor.css'
import { BlockFormattingToolbar } from './components/block-formatting-toolbar'
import { blockEditorFontFamily, type BlockEditorFont } from './utils/block-editor-fonts'

interface BlockEditorProps {
  // The editor's schema is BlockNote's default one; any other is the caller's to type.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  editor: BlockNoteEditor<any, any, any>
  editable?: boolean
  /** The typeface the doc is read in; sans unless chosen. */
  font?: BlockEditorFont
  /** Comments on the selected text, from the bar over it; no Comment button without it. */
  onComment?: () => void
}

/** A Notion-like document editor (BlockNote) in the kit's look: slash menu, drag handles, nested blocks, tables and
 *  checklists, with its formatting bar over the selected text. Its menus and panels are BlockNote's Ariakit ones, for
 *  their focus and keyboard handling, drawn by the kit's stylesheet in either colour mode. Made with `useBlockEditor`. */
export function BlockEditor({ editor, editable = true, font = 'sans', onComment }: BlockEditorProps) {
  const { colorMode } = useColorMode()
  const formattingToolbar = useCallback(() => <BlockFormattingToolbar onComment={onComment} />, [onComment])
  return (
    <ComponentsContext.Provider value={components}>
      <BlockNoteViewRaw
        editor={editor}
        editable={editable}
        theme={colorMode}
        className="bs-block-editor"
        style={{ '--bs-block-editor-font': blockEditorFontFamily(font) } as CSSProperties}
        formattingToolbar={false}
      >
        <FormattingToolbarController formattingToolbar={formattingToolbar} />
      </BlockNoteViewRaw>
    </ComponentsContext.Provider>
  )
}
