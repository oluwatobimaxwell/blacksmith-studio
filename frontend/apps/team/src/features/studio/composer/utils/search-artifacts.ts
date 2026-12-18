import type { ProjectDocument } from '@blacksmith/api'

const SHOWN = 50

/** The project's artifacts whose title holds what is typed, in the order they come, the first fifty. */
export function searchArtifacts(docs: readonly ProjectDocument[], query: string): ProjectDocument[] {
  const wanted = query.trim().toLowerCase()
  const found = wanted ? docs.filter((doc) => doc.title.toLowerCase().includes(wanted)) : docs
  return found.slice(0, SHOWN)
}
