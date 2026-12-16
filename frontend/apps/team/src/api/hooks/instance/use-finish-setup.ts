import { instanceSetupFinishMutation, useApiMutation } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** Finish setup: the required checks run again, then the first workspace is made. */
export function useFinishSetup(code: string) {
  return useApiMutation(instanceSetupFinishMutation(setupCodeHeader(code)))
}
