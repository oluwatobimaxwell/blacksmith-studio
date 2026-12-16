import { useCallback } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useStopAgentInArtifact } from '@/api/hooks/project-sessions'
import { useAgentTurn } from './use-agent-turn'

/** The agent at work on an artifact, on something asked from inside it: whether it is, whether it still waits to
 *  start, and stopping it. */
export function useArtifactAgent(doc: ProjectDocument) {
  const { stop } = useStopAgentInArtifact()
  const turn = useAgentTurn(doc)
  return {
    isWorking: turn.working,
    isWaiting: turn.waiting,
    stop: useCallback(() => stop(doc.id), [stop, doc.id]),
  }
}
