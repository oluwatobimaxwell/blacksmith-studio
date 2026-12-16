import { useMemo } from 'react'
import { useMe } from '../queries/auth'

/**
 * The caller's own personal workspace id: the first workspace they
 * manage whose kind is `personal`. Undefined for someone who has none,
 * such as a school's learner or a hiring manager who never made one.
 */
export function usePersonalWorkspaceId(): string | undefined {
  const { data } = useMe()
  return useMemo(() => {
    const workspaces = (data?.workspaces ?? []) as Array<{ id?: string; kind?: string }>
    return workspaces.find((workspace) => workspace.kind === 'personal')?.id
  }, [data])
}

/** Whether `workspaceId` is the caller's default/personal workspace. */
export function useIsPersonalWorkspace(workspaceId: string | undefined): boolean {
  const personalId = usePersonalWorkspaceId()
  return !!workspaceId && workspaceId === personalId
}
