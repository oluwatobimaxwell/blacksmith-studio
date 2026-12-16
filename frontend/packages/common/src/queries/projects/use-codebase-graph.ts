import { projectsCodebaseGraphRetrieveOptions, useApiQuery, type CodebaseGraph } from '@blacksmith/api'
import { ChannelKind, EventType } from '../../realtime'
import { useReadAgainOn } from '../use-read-again-on'

export type { CodebaseGraph }

/**
 * The repository as a graph of files and the imports between them.
 *
 * The server answers `building` the first time anybody asks and `stale`
 * when the checkout has moved past the graph, and in both cases a fresh
 * one is already queued. Read again when the project's channel says the
 * graph was walked, or the checkout it walks changed.
 */
export function useCodebaseGraph(projectId: string | undefined) {
  const options = projectsCodebaseGraphRetrieveOptions({ path: { id: projectId ?? '' } })
  useReadAgainOn(ChannelKind.Project, projectId ?? '', EventType.Codebase, options.queryKey)
  return useApiQuery({
    ...options,
    enabled: !!projectId,
    // No repository connected, or no checkout yet, is an answer rather
    // than a blip. Same reasoning as the folder listing: retrying
    // spends four requests to reach the same 400.
    retry: false,
  })
}
