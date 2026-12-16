import {
  type ProjectGithubStatus,
  githubConnectionStatusRetrieve,
  githubConnectionStatusRetrieveQueryKey,
  useApiQuery,
} from '@blacksmith/api'

/**
 * Local-truth GitHub integration status. Hits
 * `GET /api/github/connection/status/[?project_id=...]`, which reads
 * three DB layers — `GithubConnection` row, project's
 * `github_installation_id`, project's `repo_full_name` — and reports
 * the first missing layer via the `reason` enum.
 *
 * Pass a `projectId` for the project-aware check (OAuth + App + repo
 * linkage). Omit it for the user-level OAuth check. Neither variant
 * talks to GitHub, so transient outages can't flap "you're
 * disconnected" onto a project that was actually connected.
 */
export function useGithubConnectionStatus(projectId?: string) {
  const query = projectId ? { project_id: projectId } : undefined
  return useApiQuery<ProjectGithubStatus>({
    queryKey: githubConnectionStatusRetrieveQueryKey(query ? { query } : undefined),
    queryFn: async () => {
      const { data } = await githubConnectionStatusRetrieve({
        throwOnError: true,
        ...(query ? { query } : {}),
      })
      if (!data) {
        throw new Error('No status payload returned.')
      }
      return data
    },
  })
}
