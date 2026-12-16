import {
  type GithubConnection,
  githubConnectionRetrieve,
  githubConnectionRetrieveQueryKey,
  useApiQuery,
} from '@blacksmith/api'

/**
 * Reads the current user's GitHub connection.
 *
 * Resolves to `null` when the backend returns `204 No Content` (i.e. no
 * connection on file). The generated SDK type only documents the 200 case,
 * so we coerce to `null` here.
 */
export function useGithubConnection() {
  return useApiQuery<GithubConnection | null>({
    queryKey: githubConnectionRetrieveQueryKey(),
    queryFn: async () => {
      const { data, response } = await githubConnectionRetrieve({
        throwOnError: true,
      })
      if (response.status === 204) return null
      return data ?? null
    },
  })
}
