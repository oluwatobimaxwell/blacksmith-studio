import type { DocumentSaveState } from '../types'

const LABELS: Record<DocumentSaveState, string> = {
  saved: 'Saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving…',
  error: "Couldn't save",
}

/** How the header says where the document stands. */
export function saveStateLabel(state: DocumentSaveState): string {
  return LABELS[state]
}
