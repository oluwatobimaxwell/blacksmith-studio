import { carriesFiles, useDragTarget } from '../../../../molecules/file-drop'
import type { ComposerDropTarget } from '../types'

interface Args {
  allowAttachments: boolean
  disabled: boolean
  acceptFiles: (files: File[]) => void
  dropTarget?: ComposerDropTarget
  /** After something lands, so the reader can go on writing. */
  onLanded: () => void
}

/** What can be dropped on the composer: files to attach, and whatever `dropTarget` takes. One target for both, so
 *  the drag is counted once as it crosses the card's children. */
export function useComposerDrop({ allowAttachments, disabled, acceptFiles, dropTarget, onLanded }: Args) {
  const takesTarget = (types: readonly string[]) => !!dropTarget && dropTarget.accepts(types)
  const takesFiles = (types: readonly string[]) => allowAttachments && carriesFiles(types)
  const { isDragging, dragTypes, dropHandlers } = useDragTarget({
    isDisabled: disabled,
    accepts: (types) => takesTarget(types) || takesFiles(types),
    onDrop: (dataTransfer) => {
      const types = Array.from(dataTransfer.types)
      if (takesTarget(types)) dropTarget?.onDrop(dataTransfer)
      else acceptFiles(Array.from(dataTransfer.files))
      onLanded()
    },
  })
  const isHeld = !disabled && !!dropTarget?.isHeld
  return {
    isDragging: isDragging || isHeld,
    /** The drag over the composer is `dropTarget`'s rather than files. */
    isTargetDrag: isHeld || takesTarget(dragTypes),
    dropHandlers,
  }
}
