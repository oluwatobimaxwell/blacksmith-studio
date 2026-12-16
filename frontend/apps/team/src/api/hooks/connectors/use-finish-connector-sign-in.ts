import { connectorsSignInFinishCreateMutation, useApiMutation } from '@blacksmith/api'

/** Hand back what the service gave when a sign-in is done. Answers with the connector's name and the page to go
 *  back to, whose lists read themselves again when it opens. */
export function useFinishConnectorSignIn() {
  return useApiMutation(connectorsSignInFinishCreateMutation())
}
