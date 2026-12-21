import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { NEW_SPRINT_LOOKS, type NewSprintLook } from './new-sprint-looks'
import { useNewSprint } from './use-new-sprint'

interface Props {
  look?: NewSprintLook
  /** Its words, when "New" is too terse for where it sits. */
  label?: string
}

/** Start planning a sprint in the sprint plan. Absent for somebody who cannot
 *  manage the project's sprints. */
export function NewSprintButton({ look = 'quiet', label = 'New' }: Props) {
  const { projectId, project } = useCurrentProject()
  const { start, isStarting } = useNewSprint(projectId)
  if (!project?.can_manage_sprints) return null
  const { variant, size, iconSize } = NEW_SPRINT_LOOKS[look]
  return (
    <Button
      variant={variant}
      size={size}
      leftIcon={iconSize ? <Plus size={iconSize} aria-hidden /> : undefined}
      onClick={start}
      isLoading={isStarting}
    >
      {label}
    </Button>
  )
}
