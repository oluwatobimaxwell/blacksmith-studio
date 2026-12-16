import { projectsCodebaseAccessRetrieveOptions, useApiQuery, type CodebaseAccessStatus } from '@blacksmith/api'
import { ChannelKind, EventType } from '../realtime'
import { useReadAgainOn } from '../queries/use-read-again-on'

export type { CodebaseAccessStatus }

/**
 * Status of agent codebase access for a project — the four gates
 * (GitHub OAuth connected, repo linked, App installed, snapshot
 * ready) the chat tools depend on, plus the last snapshot metadata
 * (captured_at, commit_sha, failure_reason). Read again when the
 * project's channel says its checkout changed.
 */
export function useCodebaseAccess({ projectId }: { projectId: string | undefined }) {
  const options = projectsCodebaseAccessRetrieveOptions({ path: { id: projectId ?? '' } })
  useReadAgainOn(ChannelKind.Project, projectId ?? '', EventType.Codebase, options.queryKey, { action: 'snapshot' })
  return useApiQuery({ ...options, enabled: !!projectId })
}
