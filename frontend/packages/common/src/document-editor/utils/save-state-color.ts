import type { DocumentSaveState } from '../types'

const COLORS: Record<DocumentSaveState, string> = {
  saved: 'success',
  unsaved: 'warning',
  saving: 'ink.faint',
  error: 'danger',
}

/** The dot beside the save state. */
export function saveStateColor(state: DocumentSaveState): string {
  return COLORS[state]
}
