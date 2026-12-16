import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useLiveTasksList } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { isDoneWithUnmergedPr } from '@/shared/utils'

interface UseUnmergedWorkOptions {
  sprintId: string | undefined
}

/**
 * Tickets on this sprint that read as finished and whose code is not
 * in the repo.
 *
 * Reads the same unfiltered task query the board mounts, so on the
 * board tab this costs nothing and on the overview tab it costs one
 * request the page was going to make on the next click anyway.
 */
export function useUnmergedWork({ sprintId }: UseUnmergedWorkOptions): Task[] {
  const { projectId } = useCurrentProject()
  const { data } = useLiveTasksList({ projectId, sprintId })

  return useMemo(() => (data?.results ?? []).filter(isDoneWithUnmergedPr), [data])
}
