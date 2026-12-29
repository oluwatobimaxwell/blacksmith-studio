import { useRunDrawer } from '@/shared/components/run-drawer'
import { THE_AGENT } from '@/shared/utils/the-agent'
import { workingActionLabel, workingNoticeDescription, workingNoticeTitle } from '../utils'

/**
 * What the agent is working on, queued for or stopping, in a sentence, and the drawer that lists it all; null while
 * the snapshot loads and when nothing is underway, which is most of the time. A review is the agent at work too.
 */
export function useWorkingNotice() {
  const drawer = useRunDrawer()
  if (!drawer || drawer.isLoading || drawer.work.isEmpty) return null

  const { work, open } = drawer
  return {
    mode: work.mode,
    title: workingNoticeTitle(work, THE_AGENT.name),
    description: workingNoticeDescription(work),
    actionLabel: workingActionLabel(work.mode, work.actionLabel),
    open,
  }
}
