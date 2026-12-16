import { instanceSetupStepValuesOptions, useApiQuery } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** A step's values as saved; a secret only says whether it is set. */
export function useSetupStepValues(code: string, step: string) {
  return useApiQuery(instanceSetupStepValuesOptions({ ...setupCodeHeader(code), path: { step } }))
}
