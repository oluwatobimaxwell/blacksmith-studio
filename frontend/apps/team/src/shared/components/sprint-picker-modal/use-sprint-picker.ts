import { useState } from 'react'
import { useProjectBacklog, useProjectSprints } from '@/api/hooks/sprints'
import { useCurrentProject } from '@/shared/hooks'
import { sprintTargets, type SprintTarget } from '@/shared/utils/sprint-targets'

export interface UseSprintPickerArgs {
  isOpen: boolean
  /** A sprint not offered, such as the one a ticket is on already. */
  excludeSprintId?: string
  /** Picked when it opens: the backlog, or the first offered (the sprint running, else the next). */
  defaultTo: 'backlog' | 'first'
}

/** The project's sprints a ticket can go to, read once the picker opens, and the one picked. */
export function useSprintPicker({ isOpen, excludeSprintId, defaultTo }: UseSprintPickerArgs) {
  const { projectId } = useCurrentProject()
  const sprints = useProjectSprints(isOpen ? projectId : undefined)
  const backlog = useProjectBacklog(isOpen ? projectId : undefined)
  const [picked, setPicked] = useState('')
  const targets = sprintTargets(sprints.data?.results ?? [], excludeSprintId, backlog.data)
  const fallback = defaultTo === 'backlog' ? (targets.find((t) => t.id === backlog.data?.id) ?? targets[0]) : targets[0]
  const target: SprintTarget | undefined = targets.find((t) => t.id === picked) ?? fallback

  return {
    targets,
    target,
    pick: setPicked,
    /** Back to the default, for the next time it opens. */
    reset: () => setPicked(''),
    isLoading: sprints.isLoading || backlog.isLoading,
  }
}
