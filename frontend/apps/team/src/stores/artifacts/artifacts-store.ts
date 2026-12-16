import { createKeptStore } from '../persistence'
import { ARTIFACTS_KEY } from './artifacts-key'
import type { ArtifactEntry } from './artifact-entry'
import { keepUnsaved } from './keep-unsaved'

export interface ArtifactsState {
  /** Each artifact being edited, or with a change not yet saved, by its id. */
  entries: Record<string, ArtifactEntry>
}

/** The artifacts being edited: one draft each, however many editors show it, kept until it is saved. Only drafts not
 *  yet saved are kept between visits, so a change survives a reload or a crash. Read through `useArtifactDraftOf` and
 *  `useArtifactSaveState`, changed through `artifactActions`; not exported past the folder. */
export const { useStore: useArtifactsStore, storage: artifactsStorage } = createKeptStore<ArtifactsState>({
  name: ARTIFACTS_KEY,
  initial: { entries: {} },
  partialize: keepUnsaved,
})
