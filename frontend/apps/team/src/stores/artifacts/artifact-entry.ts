/** Where an artifact's latest save is. */
export type ArtifactSaving = 'idle' | 'saving' | 'error'

/** One artifact being edited: its draft, in its type's shape, and the saved version it is measured against. */
export interface ArtifactEntry {
  draft: unknown
  base: unknown
  /** The draft differs from the saved version. */
  isDirty: boolean
  saving: ArtifactSaving
  /** How many editors have it open; one with none and nothing unsaved is let go. */
  holders: number
}
