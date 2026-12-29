import { useMemo } from 'react'
import type { TaskRun } from '@blacksmith/api'
import { runWaiting } from '@/features/studio/conversation/utils/run-waiting'
import { waitingReason } from '@/features/studio/conversation/utils/waiting-reason'
import { useStableCallback } from '@/shared/hooks'
import { useRunDrawer } from '@/shared/components/run-drawer'
import type { AgentWorkerWaiting } from '../utils/agent-worker-access'

interface Args {
  /** The latest turn, or null. */
  run: TaskRun | null
  teammateName: string
  /** Asking the turn again, and whether that is on its way. */
  tryAgain: () => unknown
  isTryingAgain: boolean
  /** On a ticket: the ticket and the reader's say. */
  waitingOn?: AgentWorkerWaiting
}

/** Why the chat's latest turn waits, if it does, and asking it again where the reader may: kept the same until why it
 *  waits changes, as it reaches every turn in the chat, each memoized. */
export function useWorkerWaiting({ run, teammateName, tryAgain, isTryingAgain, waitingOn }: Args) {
  const working = useRunDrawer()
  const reason = waitingReason({ run, taskId: waitingOn?.taskId, others: working?.runs.rows ?? [], teammateName })
  const askAgain = useStableCallback(() => tryAgain())
  const canTryAgain = waitingOn?.canDecide ?? true
  return useMemo(
    () => runWaiting(reason, { tryAgain: askAgain, isTryingAgain }, canTryAgain),
    [reason, askAgain, isTryingAgain, canTryAgain],
  )
}
