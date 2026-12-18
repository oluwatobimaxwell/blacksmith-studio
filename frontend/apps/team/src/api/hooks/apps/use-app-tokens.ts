import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { issueAppToken } from './issue-app-token'
import { appTokenFreshFor, appTokenKey } from './utils/app-token-cache'

/** The person's tokens for apps' screens, one per project and app, held in the query cache: calls made together wait
 *  for one request, tabs of the same app share it, and it is asked for again shortly before it runs out or once it is
 *  refused. */
export function useAppTokens() {
  const queryClient = useQueryClient()
  return useMemo(
    () => ({
      tokenFor: async (projectId: string, installationId: string) => {
        const token = await queryClient.fetchQuery({
          queryKey: appTokenKey(projectId, installationId),
          queryFn: () => issueAppToken(projectId, installationId),
          staleTime: (query) => appTokenFreshFor(query.state.data),
        })
        return token.token
      },
      drop: (projectId: string, installationId: string) =>
        queryClient.removeQueries({ queryKey: appTokenKey(projectId, installationId) }),
    }),
    [queryClient],
  )
}
