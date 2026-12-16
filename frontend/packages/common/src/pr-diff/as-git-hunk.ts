import type { TaskPrFile } from '@blacksmith/api'

/**
 * GitHub hands each file's patch without the `---`/`+++` lines a git
 * diff opens with, and a diff parser reads those to know what it is
 * looking at. A new file has no old side and a deleted one no new side.
 */
export function asGitHunk(file: TaskPrFile): string {
  const from = file.status === 'added' ? '/dev/null' : `a/${file.path}`
  const to = file.status === 'removed' ? '/dev/null' : `b/${file.path}`
  return `--- ${from}\n+++ ${to}\n${file.patch ?? ''}`
}
