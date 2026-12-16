import { organizationsConnectorsSignInCreateMutation, useApiMutation } from '@blacksmith/api'

/** Start adding a connector its members sign in to: the admin signs in first. Answers with where to send them. */
export function useStartConnectorSignIn() {
  return useApiMutation(organizationsConnectorsSignInCreateMutation())
}
