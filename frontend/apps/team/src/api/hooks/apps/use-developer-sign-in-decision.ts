import {
  appsDeveloperSignInsApproveCreateMutation,
  appsDeveloperSignInsDenyCreateMutation,
  useApiMutation,
} from '@blacksmith/api'

/** Approving the apps CLI's sign-in for a workspace, or turning it away. Either ends it, so nothing is read again. */
export function useDeveloperSignInDecision() {
  const approve = useApiMutation(appsDeveloperSignInsApproveCreateMutation())
  const deny = useApiMutation(appsDeveloperSignInsDenyCreateMutation())
  return { approve, deny }
}
