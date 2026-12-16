import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { chatScope, useChatRunFile, type ChatTarget } from '@/api/hooks/chat'
import { useLiveStepFile } from '@/api/ws-v2'
import type { ToolStep } from '../../conversation/utils/timeline-types'

/**
 * The file an edit step left, as its sandbox had it the moment the edit
 * landed: from the socket while the run is open, from the server after. Null
 * once read for a step that kept no copy, which then shows the file as the
 * branch or the pull request has it.
 *
 * An edit's step shows as it starts and its copy only once it lands, so
 * while the run goes on, no copy is not taken as the answer.
 */
export function useStepFile(target: ChatTarget, step: ToolStep, isRunLive: boolean) {
  const { projectId = '' } = useParams<{ projectId: string }>()
  const kept = useChatRunFile(target, step.runId, step.ref, isRunLive)
  const live = useLiveStepFile(projectId, chatScope(target), step.runId, step.ref)
  const file = live ?? kept.data ?? null

  // Read again once the socket says it landed, so the server's copy is kept for the next time.
  const { refetch } = kept
  const isMissingKept = kept.data === null
  const hasLanded = live !== null
  useEffect(() => {
    if (hasLanded && isMissingKept) void refetch()
  }, [hasLanded, isMissingKept, refetch])

  return {
    file,
    /** Still finding out whether the sandbox kept one. */
    isReading: Boolean(step.ref) && !file && (kept.isLoading || (isRunLive && kept.isFetching)),
  }
}
