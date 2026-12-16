import type { ProjectDocument } from '@blacksmith/api'

/** Reading for sprints that have not started, soonest sprint first. The
 *  sort is stable, so within a sprint the list keeps its own order. */
export function upcomingDocs(docs: readonly ProjectDocument[]): ProjectDocument[] {
  return docs
    .filter((doc) => doc.is_upcoming && doc.sprint)
    .sort((a, b) => (a.sprint?.number ?? 0) - (b.sprint?.number ?? 0))
}
