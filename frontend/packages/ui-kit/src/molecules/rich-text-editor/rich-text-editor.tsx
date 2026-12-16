import { forwardRef, useEffect, useImperativeHandle, type KeyboardEvent, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { EditorContent } from '@tiptap/react'
import { RichBubbleMenu } from './rich-bubble-menu'
import { editorFrameStyles, type RichTextEditorVariant } from './editor-frame-styles'
import { RichToolbar } from './rich-toolbar'
import { useRichTextEditor } from './use-rich-text-editor'
import './rich-text-editor.css'

export interface RichTextEditorHandle {
  /** Focus the editor body (caret at the end). */
  focus: () => void
  /** Serialize the current doc to markdown. */
  getMarkdown: () => string
  /** Replace the document content with the given markdown, without
   *  firing `onChange`: the caller already holds that value. */
  setMarkdown: (markdown: string) => void
  /** Clear the document. */
  clear: () => void
}

export interface RichTextEditorProps {
  /** Initial markdown content. The editor is uncontrolled — pass a
   *  fresh `key` to remount when callers need to swap content. */
  defaultMarkdown?: string
  placeholder?: string
  isDisabled?: boolean
  /** Draws the border in the danger colour, for a field with an error. */
  isInvalid?: boolean
  /** Auto-focus the editor on mount. Defaults to false. */
  autoFocus?: boolean
  /** Min height of the editor body. Defaults to 180px. */
  minHeight?: string | number
  /** Max height of the editor body before it starts scrolling. */
  maxHeight?: string | number
  /** Hide the block toolbar. Defaults to false (shown). */
  hideToolbar?: boolean
  /** How it sits: a form input, writing on the page itself, or the whole of its container (see `editorFrameStyles`). */
  variant?: RichTextEditorVariant
  /** Hide the selection bubble menu. Defaults to false (shown). */
  hideBubbleMenu?: boolean
  /** Optional footer rendered inside the editor card (e.g. Save /
   *  Cancel buttons + keyboard hint). */
  footer?: ReactNode
  /** Fires after every transaction with the serialized markdown. */
  onChange?: (markdown: string) => void
  /** Forwarded to the outer card — use for ⌘+Enter / Esc shortcuts. */
  onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void
}

/** Tiptap-powered WYSIWYG editor that round-trips markdown. The
 *  document is uncontrolled — callers pull markdown via the
 *  imperative ref (`getMarkdown`) on save, or subscribe to `onChange`. */
export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(function RichTextEditor(
  {
    defaultMarkdown = '',
    placeholder,
    isDisabled,
    isInvalid,
    autoFocus,
    minHeight = '180px',
    maxHeight,
    hideToolbar,
    variant = 'boxed',
    hideBubbleMenu,
    footer,
    onChange,
    onKeyDown,
  },
  ref,
) {
  const { editor, getMarkdown } = useRichTextEditor({
    defaultMarkdown,
    placeholder,
    isDisabled,
    onChange,
  })

  useImperativeHandle(
    ref,
    () => ({
      focus: () => editor?.commands.focus('end'),
      getMarkdown,
      setMarkdown: (md) => editor?.commands.setContent(md, { emitUpdate: false }),
      clear: () => editor?.commands.clearContent(),
    }),
    [editor, getMarkdown],
  )

  const frame = editorFrameStyles({ variant, isInvalid, isDisabled, minHeight, maxHeight })

  useEffect(() => {
    if (!editor || !autoFocus) return
    const t = window.setTimeout(() => editor.commands.focus('end'), 0)
    return () => window.clearTimeout(t)
  }, [editor, autoFocus])

  return (
    <Box overflow="hidden" {...frame.frame} onKeyDown={onKeyDown}>
      {!hideToolbar && <RichToolbar editor={editor} px={frame.toolbarPx} />}
      {!hideBubbleMenu && <RichBubbleMenu editor={editor} />}
      <Box {...frame.body}>
        <EditorContent editor={editor} />
      </Box>
      {footer}
    </Box>
  )
})
