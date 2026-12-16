import { instanceSetupStepSaveMutation, useApiMutation } from '@blacksmith/api'
import { savedStepKeys } from './utils/saved-step-keys'
import { setupCodeHeader } from './utils/setup-code-header'

/** A step's values, saved; the step reads as done. */
export function useSaveSetupStep(code: string, step: string) {
  return useApiMutation({
    ...instanceSetupStepSaveMutation(setupCodeHeader(code)),
    invalidateKeys: savedStepKeys(code, step),
  })
}
