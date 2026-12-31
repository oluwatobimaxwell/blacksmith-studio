import type { ReactNode } from 'react'
import { StudioChat } from '@/features/studio/screen/components/studio-chat'
import type { QuickAction } from '@/features/studio/composer/utils/quick-action'
import type { AgentWorkerState } from '../hooks/use-agent-worker'

interface Props {
  projectId: string
  worker: AgentWorkerState
  /** The pull request the chat's work went to, linked under the agent's last word. */
  prUrl?: string | null
  /** The composer's quick actions, where the page has its own: a ticket's, by where its pull request stands. */
  quickActions?: readonly QuickAction[]
  /** At the chat's head, where it came from, such as the plain chat it was started from. */
  header?: ReactNode
  /** Under the empty chat, things to start from. */
  emptyBelow?: ReactNode
}

/** The agent's conversation and its box, wherever the agent is shown: the side panel, the codebase studio, or a
 *  ticket's studio. A step or test case picked in it opens in the panel the worker keeps. */
export function AgentWorkerChat({ projectId, worker, prUrl = null, quickActions, header, emptyBelow }: Props) {
  return (
    <StudioChat
      projectId={projectId}
      target={worker.target}
      work={worker.work}
      intro={worker.intro}
      skills={worker.skills}
      prUrl={prUrl}
      items={worker.items}
      isLoading={worker.isLoading}
      older={worker.older}
      cast={worker.cast}
      composer={worker.composer}
      controls={worker.controls}
      currentUserId={worker.currentUserId}
      waiting={worker.waiting}
      machines={worker.machines}
      selectedId={worker.panel.selection?.id ?? null}
      onSelect={worker.panel.open}
      quickActions={quickActions ?? worker.quickActions}
      header={header}
      emptyBelow={emptyBelow}
    />
  )
}
