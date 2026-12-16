import { instanceSetupChecksOptions, useApiQuery } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** Every check, run on arrival and when asked again; never just for coming back to the tab. */
export function useSetupChecks(code: string) {
  return useApiQuery({
    ...instanceSetupChecksOptions(setupCodeHeader(code)),
    staleTime: 0,
    refetchOnWindowFocus: false,
  })
}
