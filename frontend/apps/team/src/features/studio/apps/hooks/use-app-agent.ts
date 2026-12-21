import { useMemo } from 'react'
import type { AgentWorkerState } from '@/features/agent-worker'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import { appWorkedOnNow } from '../../conversation/utils/app-worked-on-now'
import type { AppAgent } from '../utils/app-agent'

/** The chat's agent for the app tabs beside it: the app its reply is on now, as the chat's card has it, stopping that
 *  reply, and asking it for a change in a message, with the chat brought into view. */
export function useAppAgent(worker: AgentWorkerState, showChat: () => void): AppAgent {
  const { items, controls, composer, cast } = worker
  const atWorkOn = controls.isReplying ? appWorkedOnNow(items) : ''
  const { isDisabled, sendMessage } = composer
  const { interrupt } = controls
  const { name, avatarUrl } = cast.teammate
  return useMemo(
    () => ({
      atWorkOn,
      name,
      avatar: agentMarkSrc(avatarUrl ?? undefined, true),
      stop: interrupt,
      ask: isDisabled
        ? null
        : (text: string, picture?: File) => {
            sendMessage(text, picture ? [picture] : [])
            showChat()
          },
    }),
    [atWorkOn, name, avatarUrl, interrupt, isDisabled, sendMessage, showChat],
  )
}
