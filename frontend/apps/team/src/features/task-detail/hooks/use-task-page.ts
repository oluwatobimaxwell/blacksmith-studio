import { useState } from 'react'
import { authMeRetrieveOptions, useApiQuery, type TaskNeighbours, type UserBrief } from '@blacksmith/api'
import { useTaskDetail } from '@/api/hooks/tasks'
import { useLiveTask } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'

interface UseTaskPageArgs {
  taskId: string | undefined
}

export function useTaskPage({ taskId }: UseTaskPageArgs) {
  const taskQuery = useTaskDetail({ taskId })
  const { projectId } = useCurrentProject()
  const live = useLiveTask(projectId, taskId ?? '', taskQuery.data)
  // Stepping to another ticket keeps this one up until that one has loaded, so the page swaps in place rather than
  // emptying and filling again.
  const [held, setHeld] = useState(live)
  if (live && live !== held) setHeld(live)
  const task = live ?? held
  const [heldNeighbours, setHeldNeighbours] = useState<TaskNeighbours | null>(null)
  const found = taskQuery.isPlaceholderData ? undefined : taskQuery.data?.neighbours
  if (found && found !== heldNeighbours) setHeldNeighbours(found)
  const neighbours = found ?? heldNeighbours
  const meQuery = useApiQuery({ ...authMeRetrieveOptions() })
  const me = meQuery.data ?? null

  const currentUserBrief: UserBrief | null = me
    ? {
        id: me.id,
        name: `${me.first_name ?? ''} ${me.last_name ?? ''}`.trim() || me.email,
        initials:
          `${(me.first_name?.[0] ?? '') + (me.last_name?.[0] ?? '')}`.toUpperCase() ||
          (me.email?.slice(0, 2).toUpperCase() ?? '??'),
        avatar_url: '',
      }
    : null

  return {
    task,
    /** The tickets either side of it on its board; the last ticket's, while stepping to this one. */
    neighbours,
    currentUserId: me?.id ?? null,
    currentUser: currentUserBrief,
    isLoading: taskQuery.isLoading,
    errorMessage: taskQuery.errorMessage ?? null,
  }
}
