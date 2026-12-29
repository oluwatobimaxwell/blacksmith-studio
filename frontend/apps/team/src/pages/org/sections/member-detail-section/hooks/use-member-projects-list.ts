import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Enrollment } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useHeldProjects } from './use-held-projects'
import { useProjectRemoval } from './use-project-removal'

/** The member's projects, the one unfolded to its details, opening one, and taking them off one once the reader
 *  confirms it. */
export function useMemberProjectsList(orgId: string, member: Enrollment | null) {
  const navigate = useNavigate()
  const p = useBuildPath()
  const held = useHeldProjects(orgId, member)
  const removal = useProjectRemoval(orgId, member)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  return {
    ...held,
    ...removal,
    openProject: (projectId: string) => navigate(p.build(Path.Project, { projectId })),
    /** One row unfolds at a time; unfolding it again folds it. */
    isExpanded: (projectId: string) => expandedId === projectId,
    toggle: (projectId: string) => setExpandedId((current) => (current === projectId ? null : projectId)),
  }
}

export type MemberProjectsList = ReturnType<typeof useMemberProjectsList>
