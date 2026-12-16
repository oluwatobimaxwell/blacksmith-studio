import { documentSaveState, type DocumentSaveState } from '@blacksmith/common/document-editor'
import { useArtifactsStore } from './artifacts-store'

/** Where saving an artifact is, redrawing only whoever shows it. */
export function useArtifactSaveState(id: string): DocumentSaveState {
  return useArtifactsStore((state) => {
    const entry = state.entries[id]
    if (!entry) return 'saved'
    return documentSaveState({
      isSaving: entry.saving === 'saving',
      hasError: entry.saving === 'error',
      isDirty: entry.isDirty,
    })
  })
}
