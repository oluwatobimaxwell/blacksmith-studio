import type { FlowActionRun } from '@blacksmith/api'
import { FlowMomentEnum } from '@blacksmith/api'
import { TASK_STATUS_META } from '@/shared/utils'

/** When in the ticket's life a run happened: "Entering Build", "Leaving Test". */
export function lifecycleMoment(run: Pick<FlowActionRun, 'moment' | 'stage'>): string {
  const stage = TASK_STATUS_META[run.stage].label
  return run.moment === FlowMomentEnum.ENTERED ? `Entering ${stage}` : `Leaving ${stage}`
}
