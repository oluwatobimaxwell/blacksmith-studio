import { Eraser } from 'lucide-react'
import { useBlockNoteEditor, useComponentsContext } from '@blocknote/react'

/** Takes every style off the selected text: bold, italic, code, colours and the rest. */
export function ClearFormattingButton() {
  const Components = useComponentsContext()!
  const editor = useBlockNoteEditor()
  return (
    <Components.FormattingToolbar.Button
      className="bn-button"
      label="Clear formatting"
      mainTooltip="Clear formatting"
      icon={<Eraser size={16} aria-hidden />}
      onClick={() => {
        editor.removeStyles(editor.getActiveStyles())
        editor.focus()
      }}
    />
  )
}
