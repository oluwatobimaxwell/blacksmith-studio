import { githubBranchUrl } from '@/shared/utils/github-urls'

interface Input {
  branch: string
  /** The branch on GitHub, when already known, as a ticket's is. */
  branchUrl?: string | null
  /** The repository's `owner/name`. */
  repoName?: string
  /** What the pull request merges into. */
  base?: string | null
}

/** What the details' code links to on GitHub: the branch, and the base it merges into, once known. The pull request
 *  links from its own card. */
export function environmentLinks({ branch, branchUrl, repoName, base }: Input) {
  return {
    branch: { name: branch, url: branchUrl ?? githubBranchUrl(repoName, branch) },
    base: base || null,
  }
}

export type EnvironmentLinks = ReturnType<typeof environmentLinks>
