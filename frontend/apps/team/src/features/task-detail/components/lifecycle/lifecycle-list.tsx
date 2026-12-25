import { Workflow } from 'lucide-react'
import { RecordList } from '@blacksmith/ui-kit'
import type { FlowActionRun } from '@blacksmith/api'
import { PanelEmpty } from '@blacksmith/common'
import { LifecycleRow } from './lifecycle-row'

interface LifecycleListProps {
  runs: FlowActionRun[]
  isLoading: boolean
}

/** What each Flow stage did for the ticket, oldest first, as it happens. */
export function LifecycleList({ runs, isLoading }: LifecycleListProps) {
  return (
    <RecordList
      items={runs}
      getItemKey={(run) => run.id}
      renderItem={(run) => <LifecycleRow run={run} />}
      isLoading={isLoading}
      frameEmpty={false}
      emptyState={
        <PanelEmpty
          icon={<Workflow size={20} aria-hidden />}
          title="Nothing has run yet"
          description="Each time the ticket enters or leaves a stage, what that stage does shows here."
        />
      }
    />
  )
}
