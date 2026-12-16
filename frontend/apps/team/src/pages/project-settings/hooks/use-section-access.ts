import { useMemo } from 'react'
import { useProject } from '@/api/hooks/projects'
import type { SectionAccess } from '../utils/section-access'

/** What decides this project's settings sections; undefined until the
 *  project has loaded. This app has no preview section. */
export function useSectionAccess(projectId: string | undefined): SectionAccess | undefined {
  const { data: project } = useProject(projectId)

  return useMemo(() => {
    if (!project) return undefined
    return { project, hasPreview: false }
  }, [project])
}
