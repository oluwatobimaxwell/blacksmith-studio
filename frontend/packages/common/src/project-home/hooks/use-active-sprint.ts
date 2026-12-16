import { useMemo } from 'react'
import type { Sprint } from '@blacksmith/api'
import { useLiveSprintsList } from '../../live/sprint'

/**
 * Resolves the project's current active sprint. The list endpoint
 * filters server-side on `status=active`, so we take the first row;
 * a project only ever has one active sprint at a time.
 *
 * Returns `null` when nothing is active.
 */
export function useActiveSprint(projectId: string): {
  sprint: Sprint | null
  isLoading: boolean
} {
  const { data, isLoading } = useLiveSprintsList({ projectId, status: 'active' })

  const sprint = useMemo(() => {
    const list = Array.isArray(data) ? data : (data?.results ?? [])
    return (list as Sprint[])[0] ?? null
  }, [data])

  return { sprint, isLoading }
}
