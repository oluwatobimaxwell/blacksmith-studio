import { instanceSetupReviewOptions, useApiQuery } from '@blacksmith/api'
import { setupCodeHeader } from './utils/setup-code-header'

/** Everything on one page: the checks again, each step's values, and what will be off. */
export function useSetupReview(code: string) {
  return useApiQuery({
    ...instanceSetupReviewOptions(setupCodeHeader(code)),
    staleTime: 0,
    refetchOnWindowFocus: false,
  })
}
