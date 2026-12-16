import { carriesFiles, matchesAccept } from '../utils'
import { useDragTarget } from './use-drag-target'

export interface UseFileDropOptions {
  onFiles: (files: File[]) => void
  /** Called with the files `accept` turns away. */
  onReject?: (files: File[]) => void
  /** As `<input accept>` takes it; empty lets in anything. */
  accept?: string
  isDisabled?: boolean
}

/** Files dragged onto an element. */
export function useFileDrop({ onFiles, onReject, accept, isDisabled }: UseFileDropOptions) {
  return useDragTarget({
    accepts: carriesFiles,
    isDisabled,
    onDrop: (dataTransfer) => {
      const files = Array.from(dataTransfer.files)
      const accepted = files.filter((file) => matchesAccept(file, accept))
      const rejected = files.filter((file) => !matchesAccept(file, accept))
      if (accepted.length > 0) onFiles(accepted)
      if (rejected.length > 0) onReject?.(rejected)
    },
  })
}
