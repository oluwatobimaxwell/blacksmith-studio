import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { indentCode, newLineKeepingIndent, outdentCode, type CodeEdit } from '../utils/code-edits'

/** The keys that make a text box behave like a code editor: Tab and Shift+Tab indent, Enter keeps the indent, and
 *  ⌘/Ctrl+Enter submits. Escape lets the next Tab move focus on, so the box never traps the keyboard. */
export function useCodeEditing(value: string, onChange: (value: string) => void, onSubmit?: () => void) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const selection = useRef<[number, number] | null>(null)
  const tabLeaves = useRef(false)

  // The selection is put back after React has written the new value, which would otherwise move it to the end.
  useLayoutEffect(() => {
    if (ref.current && selection.current) {
      ref.current.setSelectionRange(...selection.current)
      selection.current = null
    }
  }, [value])

  const apply = (edit: CodeEdit) => {
    selection.current = [edit.start, edit.end]
    onChange(edit.value)
  }

  return {
    ref,
    onFocus: () => {
      tabLeaves.current = false
    },
    onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.nativeEvent.isComposing) return
      const { selectionStart: start, selectionEnd: end } = event.currentTarget
      if (event.key === 'Escape') {
        tabLeaves.current = true
        return
      }
      if (event.key === 'Tab') {
        if (tabLeaves.current) return
        event.preventDefault()
        apply(event.shiftKey ? outdentCode(value, start, end) : indentCode(value, start, end))
        return
      }
      tabLeaves.current = false
      if (event.key !== 'Enter') return
      if (event.metaKey || event.ctrlKey) {
        event.preventDefault()
        onSubmit?.()
      } else if (!event.shiftKey && !event.altKey) {
        event.preventDefault()
        apply(newLineKeepingIndent(value, start, end))
      }
    },
  }
}
