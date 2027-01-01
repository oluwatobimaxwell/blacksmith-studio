import { Workflow } from 'lucide-react'
import type { FlowTicketMove } from '@blacksmith/api'
import { ChatStep } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'
import { timeOfDay } from '../../../utils/time-of-day'
import { flowMoveByline } from '../../utils/flow-move-byline'
import { flowMoveStatus } from '../../utils/flow-move-status'
import { standingBesideBox } from '../../utils/standing-beside-box'
import { useStageBox } from '../stage-box-context'
import { FlowMoveRunRow } from './flow-move-run-row'

/** A ticket of the chat moved to a stage, as a line: where to, who moved it and when, and whether its stage's actions
 *  failed or still run; opened, each action as it stands. */
export function FlowMoveCard({ move }: { move: FlowTicketMove }) {
  const box = useStageBox()
  const status = standingBesideBox(flowMoveStatus(move.runs), box?.moveId === move.id)
  return (
    <ChatStep
      icon={Workflow}
      title={`${move.task_code} moved to ${TASK_STATUS_META[move.to_status].label}`}
      detail={flowMoveByline(move.by_name, timeOfDay(move.at))}
      standing={status}
      isOpenAtFirst={status?.intent === 'danger'}
    >
      {move.runs.map((run) => (
        <FlowMoveRunRow key={run.id} run={run} />
      ))}
    </ChatStep>
  )
}
