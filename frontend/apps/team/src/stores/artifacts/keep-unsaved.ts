import type { ArtifactsState } from './artifacts-store'

/** What is kept between visits: the drafts not yet saved, as if no editor had them open and no save were running. */
export function keepUnsaved({ entries }: ArtifactsState): ArtifactsState {
  const kept: ArtifactsState['entries'] = {}
  for (const [id, entry] of Object.entries(entries)) {
    if (entry.isDirty) kept[id] = { ...entry, holders: 0, saving: 'idle' }
  }
  return { entries: kept }
}
