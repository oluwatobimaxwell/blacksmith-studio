import { useCallback, useEffect, useRef } from 'react'
import type { RichTextEditorHandle } from '../rich-text-editor'

/** Holds the editor, which keeps its own document, to a value the caller owns. A value that changes from outside,
 *  such as a form being reset, replaces the document; one the editor just sent does not, so the caret stays put. */
export function useMarkdownValue(value: string, onChange: (markdown: string) => void) {
  const ref = useRef<RichTextEditorHandle>(null)
  const sent = useRef(value)

  useEffect(() => {
    if (value === sent.current) return
    sent.current = value
    ref.current?.setMarkdown(value)
  }, [value])

  const handleChange = useCallback(
    (markdown: string) => {
      sent.current = markdown
      onChange(markdown)
    },
    [onChange],
  )

  return { ref, onChange: handleChange }
}
