import type { CodebaseSearch } from '@blacksmith/api'
import { REPO_CONTENTS } from './repo-contents'

/** Every line of the repository holding `query`, whatever its case, by file. */
export function repoSearch(query: string): CodebaseSearch {
  const files = Object.entries(REPO_CONTENTS)
    .map(([path, content]) => ({
      path,
      matches: content
        .split('\n')
        .map((text, index) => ({ line: index + 1, text }))
        .filter(({ text }) => text.toLowerCase().includes(query.toLowerCase())),
      truncated: false,
    }))
    .filter((file) => file.matches.length > 0)
    .sort((a, b) => a.path.localeCompare(b.path))
  return {
    query,
    files,
    total: files.reduce((sum, file) => sum + file.matches.length, 0),
    truncated: false,
    scope: 'branch',
  }
}
