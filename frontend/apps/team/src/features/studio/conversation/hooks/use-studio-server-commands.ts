import { useCallback, useMemo } from 'react'
import { useAnswerServerCommand, type ChatTarget } from '@/api/hooks/chat'
import { useLiveServerCommands } from '@/api/ws-v2'
import { serverCommandMatches } from '../utils/server-command-matches'
import { type TimelineItem } from '../utils/timeline-types'

interface Args {
  projectId: string
  target: ChatTarget
  items: readonly TimelineItem[]
  canAnswer: boolean
}

/** The commands the teammate asked to run on the server, each with its card in the chat, and allowing or declining
 *  the one that waits. The same object while nothing changes, so the cards drawn from it do not draw again. */
export function useStudioServerCommands({ projectId, target, items, canAnswer }: Args) {
  const commands = useLiveServerCommands(projectId, target)
  const matches = useMemo(() => serverCommandMatches(items, commands), [items, commands])
  const { mutate, isPending, variables, errorMessage } = useAnswerServerCommand(target)
  const answer = useCallback((commandId: string, isAllowed: boolean) => mutate({ commandId, isAllowed }), [mutate])
  const answeringId = isPending ? (variables?.commandId ?? null) : null

  return useMemo(
    () => ({ matches, canAnswer, answer, answeringId, errorMessage }),
    [matches, canAnswer, answer, answeringId, errorMessage],
  )
}

export type StudioServerCommands = ReturnType<typeof useStudioServerCommands>
