import { useMemo } from 'react'
import { EditFileButton } from '../components/edit-file-button'
import type { FileEditing } from './use-file-editing'

/** What the file's viewer shows and does for editing: Edit beside copy and close, and a double-click on the code
 *  opening the editor. Each kept the same while editing stands as it did, so the viewer, which redraws a node per line
 *  and token, is left alone by redraws around it. */
export function useFileViewActions({ canEdit, needsMachine, start }: FileEditing) {
  const actions = useMemo(
    () => (canEdit ? <EditFileButton needsMachine={needsMachine} onStart={() => start()} /> : undefined),
    [canEdit, needsMachine, start],
  )
  return { actions, onCodeDoubleClick: canEdit && !needsMachine ? start : undefined }
}
