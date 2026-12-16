import { instanceSetupStepTestMutation, useApiMutation } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** Tries a step's saved values against the service they are for. */
export function useTestSetupStep(code: string) {
  return useApiMutation(instanceSetupStepTestMutation(setupCodeHeader(code)))
}
