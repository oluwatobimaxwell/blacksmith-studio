import { LayoutGrid } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import { SPRINT_EMPTY_DESCRIPTION } from '@/shared/utils'

/** No sprint running: the Sprints page's empty state, and the way to plan one. */
export function SprintEmpty({ hasHadASprint }: { hasHadASprint: boolean }) {
  return (
    <EmptyState
      icon={<LayoutGrid />}
      title={hasHadASprint ? 'No sprint running' : 'No sprints yet'}
      description={SPRINT_EMPTY_DESCRIPTION}
      action={
        <NewSprintButton look="callout" label={hasHadASprint ? 'Plan the next sprint' : 'Plan your first sprint'} />
      }
    />
  )
}
