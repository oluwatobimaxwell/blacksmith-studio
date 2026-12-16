import { useElapsedSince } from '@/shared/hooks'
import { formatElapsed } from '@/shared/utils'
import { isoSeconds } from '../../run/utils/run-clock/iso-seconds'
import { toolSpan } from '../utils/tool-summary'
import { type ToolStep } from '../../conversation/utils/timeline-types'

interface Args {
  steps: readonly ToolStep[]
  isLive: boolean
  /** When the work began, for steps kept before they were timed. */
  startedAt?: string | null
}

/** How long a stretch of work has taken: ticking while it runs, first step to last once it has stopped. */
export function useWorkClock({ steps, isLive, startedAt }: Args) {
  const since = steps[0]?.at ?? startedAt ?? null
  const elapsed = useElapsedSince(isLive && since ? isoSeconds(since) : null)
  return {
    isLive,
    /** "02:14" while it runs, "1 min 48s" once it has stopped, or null when nothing was timed. */
    label: isLive ? (elapsed === null ? null : formatElapsed(elapsed)) : toolSpan(steps),
  }
}
