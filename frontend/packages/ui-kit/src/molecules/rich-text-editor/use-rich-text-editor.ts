import { useEffect } from 'react'
import { useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Markdown } from 'tiptap-markdown'

interface UseRichTextEditorArgs {
  /** Initial markdown content. The editor is uncontrolled — re-mount
   *  (via `key`) when callers need to swap content. */
  defaultMarkdown: string
  placeholder?: string
  isDisabled?: boolean
  /** Fires after every doc transaction with the serialized markdown. */
  onChange?: (markdown: string) => void
}

export interface UseRichTextEditorReturn {
  editor: Editor | null
  /** Serialize the current doc to markdown. */
  getMarkdown: () => string
}

/** Tiptap editor configured for markdown round-trip. StarterKit +
 *  Link + Placeholder + TaskList, with `tiptap-markdown` handling
 *  serialization in both directions. */
export function useRichTextEditor({
  defaultMarkdown,
  placeholder = 'Type…',
  isDisabled,
  onChange,
}: UseRichTextEditorArgs): UseRichTextEditorReturn {
  const editor = useEditor({
    editable: !isDisabled,
    extensions: [
      StarterKit.configure({
        link: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      Placeholder.configure({ placeholder }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Markdown.configure({
        html: false,
        tightLists: true,
        bulletListMarker: '-',
        linkify: true,
        breaks: false,
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: defaultMarkdown,
    editorProps: {
      attributes: {
        class: 'rich-prose',
        spellcheck: 'true',
      },
    },
    onUpdate: onChange
      ? ({ editor: e }) => {
          const storage = e.storage as unknown as {
            markdown?: { getMarkdown: () => string }
          }
          onChange(storage.markdown?.getMarkdown() ?? '')
        }
      : undefined,
  })

  // `editable` is read once when the editor is made; this keeps it with the prop after.
  useEffect(() => {
    editor?.setEditable(!isDisabled, false)
  }, [editor, isDisabled])

  return {
    editor,
    getMarkdown: () => {
      if (!editor) return defaultMarkdown
      const storage = editor.storage as unknown as {
        markdown?: { getMarkdown: () => string }
      }
      return storage.markdown?.getMarkdown() ?? ''
    },
  }
}
