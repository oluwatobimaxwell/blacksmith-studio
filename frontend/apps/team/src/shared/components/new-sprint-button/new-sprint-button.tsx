import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { useNewSprint } from './use-new-sprint'

interface Props {
  /** The bold call to action where starting a sprint is the one thing to do, such as an empty page; a quiet "New"
   *  beside a list otherwise. */
  isPrimary?: boolean
  /** Its words, when "New" is too terse for where it sits. */
  label?: string
}

/** Start planning a sprint in the sprint plan. Absent for somebody who cannot
 *  manage the project's sprints. */
export function NewSprintButton({ isPrimary = false, label = 'New' }: Props) {
  const { projectId, project } = useCurrentProject()
  const { start, isStarting } = useNewSprint(projectId)
  if (!project?.can_manage_sprints) return null
  return (
    <Button
      variant={isPrimary ? 'primary' : 'ghost'}
      size={isPrimary ? 'md' : 'sm'}
      leftIcon={<Plus size={isPrimary ? 16 : 14} aria-hidden />}
      onClick={start}
      isLoading={isStarting}
    >
      {label}
    </Button>
  )
}
