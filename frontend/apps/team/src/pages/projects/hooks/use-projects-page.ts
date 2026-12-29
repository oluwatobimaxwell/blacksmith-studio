import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useWorkProjects } from '@/api/hooks/organizations'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentWorkspace } from '@/shared/hooks'
import { useCreateProject } from '@/shared/hooks/use-create-project'
import { usePagedSearch } from '@/shared/hooks/use-paged-search'
import { pagedResult } from '@/shared/utils/paged-result'
import { projectListingRow, projectsEmptyCopy, type ProjectListingRow, type ProjectsTab } from '../utils'

const PAGE_SIZE = 20

/** The Projects page: a page of the projects the reader may see, active or archived, searched by name, and the way
 *  to start one for someone who may. */
export function useProjectsPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const p = useBuildPath()
  const { workspaceId } = useCurrentWorkspace()
  const create = useCreateProject()
  const list = usePagedSearch<ProjectsTab>('status', 'active')
  const result = pagedResult(
    useWorkProjects(workspaceId ?? undefined, {
      status: list.tab,
      search: list.term,
      page: list.page,
      pageSize: PAGE_SIZE,
    }),
  )

  const rows = useMemo<ProjectListingRow[]>(
    () =>
      result.items.map((project) =>
        projectListingRow(
          project,
          {
            project: (projectId) => p.build(Path.Project, { projectId }),
            roster: (orgProjectId) => p.build(Path.ProjectRoster, { orgProjectId }),
          },
          location,
        ),
      ),
    [result.items, p, location],
  )

  return {
    ...list,
    ...result,
    rows,
    pageSize: PAGE_SIZE,
    empty: projectsEmptyCopy(list.tab, list.term),
    /** No project at all, before any slice or search: the page is its empty state alone. */
    isPageEmpty: !result.isLoading && !result.errorMessage && list.tab === 'active' && !list.term && result.total === 0,
    canCreate: create.canCreate,
    /** The empty list offers a first project only where one would show up. */
    offersNewProject: create.canCreate && list.tab === 'active' && !list.term,
    onNewProject: () => navigate(create.setupPath),
  }
}
