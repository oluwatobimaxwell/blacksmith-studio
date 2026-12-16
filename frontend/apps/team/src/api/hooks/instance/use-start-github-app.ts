import { instanceSetupGithubStartMutation, useApiMutation } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** The manifest GitHub is asked to make the App from, and where to post it. */
export function useStartGithubApp(code: string) {
  return useApiMutation(instanceSetupGithubStartMutation(setupCodeHeader(code)))
}
