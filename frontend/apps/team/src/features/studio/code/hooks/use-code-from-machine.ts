import { useEffect, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { chatOwnerId, chatScope, chatWorkEndpoints, type ChatTarget } from '@/api/hooks/chat'
import { lastTaskEvent, useTaskLiveMessages } from '@/api/ws-v2'

/** The files, the file open and the change are read again whenever the sandbox's tree is, after each reply, so the
 *  Code and Changes pages show what the teammate wrote before it is pushed. */
export function useCodeFromMachine(projectId: string, target: ChatTarget) {
  const queryClient = useQueryClient()
  const ownerId = chatOwnerId(target)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scope = useMemo(() => chatScope(target), [ownerId])
  const messages = useTaskLiveMessages(projectId, scope)
  const read = lastTaskEvent(messages, 'machine_code', scope)

  useEffect(() => {
    if (!read) return
    for (const queryKey of chatWorkEndpoints(target).codeKeys) void queryClient.invalidateQueries({ queryKey })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, ownerId, queryClient])
}
