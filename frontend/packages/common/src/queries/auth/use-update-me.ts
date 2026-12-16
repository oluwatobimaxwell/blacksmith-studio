import { useQueryClient } from '@tanstack/react-query'
import { authMePartialUpdate, authMeRetrieveQueryKey, useApiMutation, type User } from '@blacksmith/api'

interface UpdateMeBody {
  first_name?: string
  last_name?: string
  /** Training identity, held on the account and inherited by every
   *  project created after it is set. */
  archetype?: string
  specialization?: string
}

/**
 * PATCH the current user's profile. The generated mutation helper
 * marks the body as `never` (no inline serializer on the view), so we
 * wrap `authMePartialUpdate` directly and pass the body through.
 */
export function useUpdateMe() {
  const queryClient = useQueryClient()
  return useApiMutation<User, UpdateMeBody>({
    mutationFn: async (body) => {
      const { data } = await authMePartialUpdate({
        body: body as never,
        throwOnError: true,
      })
      return data as User
    },
    onSuccess: (next) => {
      queryClient.setQueryData(authMeRetrieveQueryKey(), next)
    },
  })
}
