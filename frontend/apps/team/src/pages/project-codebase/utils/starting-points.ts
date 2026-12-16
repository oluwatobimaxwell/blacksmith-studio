import type { CodebaseDirEntry } from '@blacksmith/api'

/** Four is a suggestion; more is a second file tree. */
const MAX = 4

/**
 * Files nobody opens to understand a project. A lock file is
 * generated, a licence is boilerplate, and both are large enough to
 * look important in a short list.
 */
function isNoise(name: string): boolean {
  const lower = name.toLowerCase()
  return (
    lower.includes('-lock.') || lower.endsWith('.lock') || lower.startsWith('license') || lower.startsWith('licence')
  )
}

/**
 * A few files worth opening first, from the repository root.
 *
 * The root rather than anywhere deeper because it is the one folder
 * already fetched — the tree asks for it on mount and this reads the
 * same cache entry, so the suggestions cost no request. It is also
 * where the orienting files actually live: the README, the compose
 * file, the manifest that names the project.
 *
 * README first wherever it exists, which is the one file in a
 * repository written to be read first.
 */
export function startingPoints(entries: CodebaseDirEntry[] | undefined): string[] {
  const files = (entries ?? [])
    .filter((entry) => entry.type === 'file')
    .map((entry) => entry.name)
    .filter((name) => !isNoise(name))

  const readme = files.find((name) => name.toLowerCase().startsWith('readme'))
  const rest = files.filter((name) => name !== readme)

  return (readme ? [readme, ...rest] : rest).slice(0, MAX)
}
