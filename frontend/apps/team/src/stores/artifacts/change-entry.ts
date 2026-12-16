import type { ArtifactEntry } from './artifact-entry'
import { useArtifactsStore } from './artifacts-store'

/** An artifact's entry changed, or let go when the change gives none. */
export function changeEntry(id: string, change: (was: ArtifactEntry | undefined) => ArtifactEntry | undefined) {
  useArtifactsStore.setState(({ entries }) => {
    const { [id]: was, ...others } = entries
    const next = change(was)
    if (next === was) return { entries }
    return { entries: next ? { ...others, [id]: next } : others }
  })
}

/** An entry no editor holds, with nothing unsaved and no save running, is let go. */
export const settled = (entry: ArtifactEntry) =>
  entry.holders <= 0 && !entry.isDirty && entry.saving !== 'saving' ? undefined : entry
