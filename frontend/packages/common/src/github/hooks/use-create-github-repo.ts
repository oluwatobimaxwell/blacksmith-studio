import { githubReposCreateMutation, githubReposListQueryKey, useApiMutation, type GithubRepo } from '@blacksmith/api'
import { useQueryClient } from '@tanstack/react-query'

/** The server answers 403 with this code when the GitHub App has not
 *  been granted repository administration on the account. It means
 *  "we can't do this for you", not "your token is stale", so the UI
 *  points at github.com/new instead of asking them to reconnect. */
export const GITHUB_PERMISSION_REQUIRED = 'github_permission_required'

/** The server answers 409 with this code when the account already has
 *  a repository of that name. Usually a project deleted in Blacksmith
 *  whose repository stayed behind, because deleting a project does not
 *  delete somebody's code. Distinct from a permission problem: the fix
 *  is another name, not another grant. */
export const REPO_NAME_TAKEN = 'repo_name_taken'

/**
 * Creates a repository on the caller's GitHub account.
 *
 * The new repo is written into the picker's cache rather than
 * invalidated: the server returns it in the same shape the listing
 * yields, so refetching would spend a browser → Django → GitHub round
 * trip (and rate-limit budget) to learn something already in hand.
 */
export function useCreateGithubRepo() {
  const queryClient = useQueryClient()
  return useApiMutation({
    ...githubReposCreateMutation(),
    onSuccess: (repo: GithubRepo) => {
      queryClient.setQueryData(githubReposListQueryKey(), (previous: GithubRepo[] | undefined) =>
        previous ? [repo, ...previous] : previous,
      )
      return repo
    },
  })
}
