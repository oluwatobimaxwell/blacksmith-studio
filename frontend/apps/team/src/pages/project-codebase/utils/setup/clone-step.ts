import type { SetupStep } from './types'

/** Where both routes start, and the only step a repository we did
 *  not scaffold gets. */
export function cloneStep(repoFullName: string | null | undefined): SetupStep {
  return {
    title: 'Get the code',
    commands: repoFullName
      ? `git clone https://github.com/${repoFullName}.git\ncd ${repoName(repoFullName)}`
      : 'git clone <your repository>',
  }
}

function repoName(repoFullName: string): string {
  return repoFullName.split('/').pop() ?? repoFullName
}
