import type { ProjectDocument } from '@blacksmith/api'

/** The `most` of the project's artifacts the person opened last, the latest first. */
export function recentlyRead(docs: readonly ProjectDocument[], most: number): ProjectDocument[] {
  return docs
    .filter((doc) => doc.last_read_at)
    .sort((a, b) => (b.last_read_at ?? '').localeCompare(a.last_read_at ?? ''))
    .slice(0, most)
}
