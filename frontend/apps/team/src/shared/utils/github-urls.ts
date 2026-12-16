const GITHUB = 'https://github.com'

/** A repository on GitHub, from its `owner/name`; none without one. */
export function githubRepoUrl(fullName: string | undefined | null): string | null {
  return fullName ? `${GITHUB}/${fullName}` : null
}

/** A branch of a repository on GitHub; none without either. */
export function githubBranchUrl(fullName: string | undefined | null, branch: string): string | null {
  const repo = githubRepoUrl(fullName)
  return repo && branch ? `${repo}/tree/${branch}` : null
}

const PULL = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/pull\/(\d+)\/?$/

/** A pull request's link read back as its repository and number; none for any other link. */
export function githubPullOf(url: string | undefined): { repo: string; number: number } | null {
  const [, repo, number] = (url && PULL.exec(url)) || []
  return repo && number ? { repo, number: Number(number) } : null
}
