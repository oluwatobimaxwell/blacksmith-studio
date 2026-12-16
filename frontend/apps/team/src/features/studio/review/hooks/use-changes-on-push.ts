import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { TaskRun } from '@blacksmith/api'
import { chatOwnerId, chatWorkEndpoints, type ChatTarget } from '@/api/hooks/chat'

/** The code, the change and its turns are read again whenever a turn pushes a new commit, so the page shows the branch
 *  as it now is. */
export function useChangesOnPush(target: ChatTarget, runs: readonly TaskRun[]) {
  const queryClient = useQueryClient()
  const headSha = [...runs].reverse().find((run) => run.commit_sha)?.commit_sha ?? ''
  // Keyed by whose chat, not the target object, which a caller may build afresh on each render.
  const ownerId = chatOwnerId(target)

  useEffect(() => {
    if (!headSha) return
    for (const queryKey of chatWorkEndpoints(target).codeKeys) void queryClient.invalidateQueries({ queryKey })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headSha, ownerId, queryClient])
}
