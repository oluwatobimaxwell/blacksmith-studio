import type { DocumentSaveState } from '../types'

interface DocumentSaveStateArgs {
  isSaving: boolean
  hasError: boolean
  isDirty: boolean
}

/** Where the document stands against what is saved, for the header. */
export function documentSaveState({ isSaving, hasError, isDirty }: DocumentSaveStateArgs): DocumentSaveState {
  if (isSaving) return 'saving'
  if (hasError) return 'error'
  return isDirty ? 'unsaved' : 'saved'
}
