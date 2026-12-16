import { instanceSetupGithubCallbackMutation, useApiMutation } from '@blacksmith/api'
import { savedStepKeys } from './utils/saved-step-keys'
import { setupCodeHeader } from './utils/setup-code-header'

/** The App GitHub made, traded for its keys and saved; answers with its install page. */
export function useFinishGithubApp(code: string) {
  return useApiMutation({
    ...instanceSetupGithubCallbackMutation(setupCodeHeader(code)),
    invalidateKeys: savedStepKeys(code, 'github'),
  })
}
