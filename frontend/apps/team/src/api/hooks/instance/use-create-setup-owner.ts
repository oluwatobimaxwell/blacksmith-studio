import { instanceSetupOwnerMutation, instanceSetupStateQueryKey, useApiMutation } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** The owner's account, made in the Firebase project and on the instance. */
export function useCreateSetupOwner(code: string) {
  return useApiMutation({
    ...instanceSetupOwnerMutation(setupCodeHeader(code)),
    invalidateKeys: [instanceSetupStateQueryKey(setupCodeHeader(code))],
  })
}
