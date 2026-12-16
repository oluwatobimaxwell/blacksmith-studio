import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { ProjectDocument } from '@blacksmith/api'
import { projectDocDetailQueryKey, projectDocsQueryKey, useMarkProjectDocRead } from '../../queries/project-docs'

interface UseAutoMarkReadArgs {
  doc: ProjectDocument | undefined
  projectId: string | undefined
}

/** Fires `mark-read` once per (doc, content version) the apprentice
 *  opens. The latch is keyed on `updated_at` so an agent re-stamp
 *  prompts a fresh read receipt the next time they open it. */
export function useAutoMarkRead({ doc, projectId }: UseAutoMarkReadArgs): void {
  const markRead = useMarkProjectDocRead()
  const queryClient = useQueryClient()
  const lastFiredFor = useRef<string | null>(null)

  useEffect(() => {
    if (!doc || !projectId) return
    if (doc.is_read) return
    const signature = `${doc.id}@${doc.updated_at}`
    if (lastFiredFor.current === signature) return
    lastFiredFor.current = signature

    markRead.mutate(
      { path: { id: doc.id } },
      {
        onSuccess: (updated) => {
          queryClient.setQueryData(projectDocDetailQueryKey(doc.id), updated)
          queryClient.invalidateQueries({
            queryKey: projectDocsQueryKey(projectId),
          })
        },
      },
    )
  }, [doc, projectId, markRead, queryClient])
}
