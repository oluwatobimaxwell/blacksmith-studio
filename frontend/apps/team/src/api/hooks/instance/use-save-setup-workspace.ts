import { instanceSetupStateQueryKey, instanceSetupWorkspaceMutation, useApiMutation } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** The first workspace's name. It is made when setup finishes. */
export function useSaveSetupWorkspace(code: string) {
  return useApiMutation({
    ...instanceSetupWorkspaceMutation(setupCodeHeader(code)),
    invalidateKeys: [instanceSetupStateQueryKey(setupCodeHeader(code))],
  })
}
