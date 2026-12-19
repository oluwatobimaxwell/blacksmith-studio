import { organizationsAppsBundlesReviewCreateMutation, useApiMutation } from '@blacksmith/api'

/** What adding an uploaded bundle would do, read before anything is added. */
export function useAppBundleReview() {
  return useApiMutation(organizationsAppsBundlesReviewCreateMutation())
}
