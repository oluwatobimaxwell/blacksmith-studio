import {
  authAccountDeletionCreateMutation,
  authAccountDeletionRetrieveOptions,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'

/** The reasons to pick from when leaving, and when the account goes if that is set. */
export function useAccountDeletion() {
  return useApiQuery({ ...authAccountDeletionRetrieveOptions() })
}

/** Setting the account to be deleted after the grace period; signing in before then keeps it. */
export function useRequestAccountDeletion() {
  return useApiMutation({ ...authAccountDeletionCreateMutation() })
}
