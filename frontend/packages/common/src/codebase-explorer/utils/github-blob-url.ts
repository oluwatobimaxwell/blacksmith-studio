/**
 * Where a file lives on GitHub.
 *
 * `HEAD` unless a branch is named: the clone tracks the default
 * branch and GitHub resolves `HEAD` to whatever that is, so the link
 * stays right on a repository that renamed `master` or never had one.
 * A ticket's files name its branch.
 */
export function githubBlobUrl(repoFullName: string | null | undefined, path: string, ref = 'HEAD'): string | null {
  if (!repoFullName) return null
  return `https://github.com/${repoFullName}/blob/${ref}/${path}`
}
