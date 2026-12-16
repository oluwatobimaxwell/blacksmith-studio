import { githubProjectsActiveReviewsCancelCreateMutation, useApiMutation } from '@blacksmith/api'

/**
 * Ask the pass on this pull request to stop.
 *
 * A request, not a kill. The worker reads the mark at its own
 * decision points — before it opens the checkout, and again before it
 * publishes — so a review already reading the diff finishes that read
 * and throws it away. What this guarantees is that nothing reaches the
 * pull request.
 *
 * Answers 200 whether or not there was anything to stop: pressing the
 * button on a review that has just finished is not an error. The
 * project's channel sends every open tab the reviews as they now are.
 */
export function useCancelReview() {
  return useApiMutation(githubProjectsActiveReviewsCancelCreateMutation())
}
