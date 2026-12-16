import { instanceSetupStateOptions, useApiQuery } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** How far setup has got. Asking it is how a setup code is checked. */
export function useSetupState(code: string) {
  return useApiQuery({ ...instanceSetupStateOptions(setupCodeHeader(code)), enabled: !!code, retry: false })
}
