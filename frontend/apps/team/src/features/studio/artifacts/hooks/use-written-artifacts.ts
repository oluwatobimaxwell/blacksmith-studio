import { useMemo } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useProjectDocs } from '@/api/hooks/project-docs'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { writtenArtifacts } from '../utils/written-artifacts'

/** The artifacts a studio chat's teammate wrote or changed, kept as the chat's on the server; none for a ticket's. */
export function useWrittenArtifacts(target: StudioSubject, hrefOf: (doc: Pick<ProjectDocument, 'id'>) => string) {
  const session = target.kind === 'session' ? target : undefined
  const { data } = useProjectDocs(session?.projectId, session?.sessionId)
  return useMemo(() => writtenArtifacts(data?.results ?? [], hrefOf), [data, hrefOf])
}
