import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import type { TaskNavRef } from '../../hooks'

interface Props {
  direction: 'prev' | 'next'
  target: TaskNavRef | null
  sprintId: string
}

/** One step to the task before or after this one on the sprint board. */
export function TaskStepLink({ direction, target, sprintId }: Props) {
  const p = useBuildPath()
  const isPrev = direction === 'prev'
  const Icon = isPrev ? ChevronLeft : ChevronRight
  const shortcut = isPrev ? 'J' : 'K'

  if (!target) {
    return (
      <IconButton
        aria-label={isPrev ? 'No previous task' : 'No next task'}
        icon={<Icon size={15} aria-hidden />}
        variant="ghost"
        size="xs"
        borderRadius="full"
        isDisabled
      />
    )
  }

  return (
    // One string: a row of `Text` nodes would reset the tooltip's own size.
    <Tooltip label={`${isPrev ? 'Previous' : 'Next'} task · ${target.code} (${shortcut})`} openDelay={400}>
      <IconButton
        as={Link}
        to={p.build(Path.TaskDetail, { sprintId, taskId: target.id })}
        aria-label={isPrev ? 'Previous task' : 'Next task'}
        icon={<Icon size={15} aria-hidden />}
        variant="ghost"
        size="xs"
        borderRadius="full"
      />
    </Tooltip>
  )
}
