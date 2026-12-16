import type { ArtifactEntry } from '@/stores'

/** Whether an entry has something to save now: unsaved, nothing saving, and changed, or just done saving with more
 *  written meanwhile. A failed save waits for the next change rather than trying again and again. */
export const wantsSave = (entry: ArtifactEntry | undefined, was: ArtifactEntry | undefined) =>
  !!entry?.isDirty &&
  entry.saving !== 'saving' &&
  (entry.draft !== was?.draft || (was?.saving === 'saving' && entry.saving === 'idle'))
