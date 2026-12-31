import { Box } from '@chakra-ui/react'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import type { Task } from '@blacksmith/api'
import { CappedList } from '@/shared/components/dashboard-card'
import { useFlowApprove } from '../hooks/use-flow-approve'
import type { WaitOnYou } from '../utils'
import { FlowWaitList } from './flow-wait-list'

/** The most the board lists over its stages, so a long queue never pushes the board down; the rest opens in a drawer. */
const SHOWN = 3

/** The tickets that cannot move until the person does something, oldest first, as the page's own rows under a heading
 *  that folds: the first few here and all of them a click away. One to accept is approved here. Nothing when none wait
 *  on them. */
export function WaitingOnYou({ waits, onOpen }: { waits: WaitOnYou[]; onOpen: (task: Task) => void }) {
  const approval = useFlowApprove()
  if (waits.length === 0) return null
  return (
    <Box mb="lg">
      <FoldingGroup label="Waiting on you" count={waits.length} isOnPage>
        <CappedList
          items={waits}
          shown={SHOWN}
          render={(items) => (
            <FlowWaitList
              waits={items}
              onOpen={onOpen}
              onApprove={approval.approve}
              approvingId={approval.approvingId}
            />
          )}
          title="Waiting on you"
          subtitle="Every ticket that cannot move until you do something, oldest first."
        />
      </FoldingGroup>
      {approval.dialog}
    </Box>
  )
}
