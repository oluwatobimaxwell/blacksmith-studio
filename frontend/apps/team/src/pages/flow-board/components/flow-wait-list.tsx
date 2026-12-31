import { RecordList } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import type { WaitOnYou } from '../utils'
import { FlowWaitRow } from './flow-wait-row'

interface Props {
  waits: WaitOnYou[]
  onOpen: (task: Task) => void
  onApprove: (task: Task) => void
  approvingId: string | null
}

/** The tickets waiting on the person, a row each; one to accept is approved from its row. */
export function FlowWaitList({ waits, onOpen, onApprove, approvingId }: Props) {
  return (
    <RecordList
      items={waits}
      getItemKey={(wait) => wait.task.id}
      renderItem={(wait) => (
        <FlowWaitRow
          wait={wait}
          onOpen={onOpen}
          onApprove={wait.reason === 'accept' ? onApprove : undefined}
          isApproving={approvingId === wait.task.id}
        />
      )}
      isOnPage
    />
  )
}
