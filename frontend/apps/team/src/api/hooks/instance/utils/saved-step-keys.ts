import { instanceSetupStateQueryKey, instanceSetupStepValuesQueryKey } from '@blacksmith/api'
import { setupCodeHeader } from './setup-code-header'

/** What a saved step makes stale: the setup state, and the step's own values. */
export function savedStepKeys(code: string, step: string) {
  return [
    instanceSetupStateQueryKey(setupCodeHeader(code)),
    instanceSetupStepValuesQueryKey({ ...setupCodeHeader(code), path: { step } }),
  ]
}
