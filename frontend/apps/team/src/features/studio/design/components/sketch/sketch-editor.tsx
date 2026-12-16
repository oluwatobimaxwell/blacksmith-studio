import { ModalShell } from '@blacksmith/ui-kit'
import type { Sketch } from '../../utils/sketch'
import { SketchEditorBody } from './sketch-editor-body'

export interface SketchEditorProps {
  /** The screenshot to draw on, at an address a canvas may read; nothing shows without one. */
  src: string | null
  /** The drawing being opened again, if any. */
  initial: Sketch | null
  isSaving: boolean
  onCancel: () => void
  onDone: (sketch: Sketch) => void
}

/** Drawing on a note's screenshot: boxes, arrows, a pen and labels, kept as layers and burned into the picture. */
export function SketchEditor({ src, initial, isSaving, onCancel, onDone }: SketchEditorProps) {
  return (
    <ModalShell isOpen={!!src} onClose={onCancel} maxW="1180px" height="86vh" hideCloseButton>
      {src && (
        <SketchEditorBody
          key={src}
          src={src}
          initial={initial}
          isSaving={isSaving}
          onCancel={onCancel}
          onDone={onDone}
        />
      )}
    </ModalShell>
  )
}
