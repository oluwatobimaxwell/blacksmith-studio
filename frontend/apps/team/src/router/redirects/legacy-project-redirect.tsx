import { Center, Spinner } from '@chakra-ui/react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { useProject } from '@/api/hooks/projects'
import NotFoundPage from '@/shared/components/not-found-page'

/**
 * Legacy `/[projectId]/...` URLs (already-sent emails, stale
 * bookmarks) match this catchall. We resolve the project's
 * `organization` and Navigate-replace to the workspace-scoped shape
 * `/[workspaceId]/projects/[projectId]/...` so the URL bar reads
 * canonically for anyone landing here.
 *
 * A garbage first-segment (e.g. `/foo/bar`) fails the project fetch
 * and lands on the shared NotFoundPage — the same experience as
 * before the workspace prefix existed.
 */
export function LegacyProjectRedirect() {
  const params = useParams<{ legacyProjectId: string; '*'?: string }>()
  const location = useLocation()
  const rawFirst = params.legacyProjectId ?? ''
  const rawRest = params['*'] ?? ''
  // Older notification links dropped the workspace segment entirely and
  // shipped as `/projects/:id/...` — that lands here with the literal
  // string "projects" as the first segment. Peel one level so the
  // resolver still finds the project.
  const isProjectsPrefix = rawFirst === 'projects'
  const [nextSegment, ...restSegments] = rawRest.split('/')
  const projectId = isProjectsPrefix ? (nextSegment ?? '') : rawFirst
  const rest = isProjectsPrefix ? restSegments.join('/') : rawRest
  const { data: project, isLoading, isError } = useProject(projectId)

  if (isLoading) {
    return (
      <Center minH="screen">
        <Spinner size="md" />
      </Center>
    )
  }

  if (isError || !project || !project.organization) {
    return <NotFoundPage />
  }

  const target =
    `/${project.organization}/projects/${projectId}` + (rest ? `/${rest}` : '') + location.search + location.hash

  return <Navigate to={target} replace />
}
