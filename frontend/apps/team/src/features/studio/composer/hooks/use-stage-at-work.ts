import { useMemo } from 'react'
import { stageAtWork } from '../../conversation/utils/stage-at-work'
import type { TimelineItem } from '../../conversation/utils/timeline-types'

/** The stage agent to keep over the composer, read again only when the chat's items change. */
export function useStageAtWork(items: readonly TimelineItem[]) {
  return useMemo(() => stageAtWork(items), [items])
}
