import { repositoryName } from '@/shared/utils/repository-name'
import type { SetupStep } from './types'

/** Where both routes start, and the only step a repository we did
 *  not scaffold gets. */
export function cloneStep(repoFullName: string | null | undefined): SetupStep {
  return {
    title: 'Get the code',
    commands: repoFullName
      ? `git clone https://github.com/${repoFullName}.git\ncd ${repositoryName(repoFullName)}`
      : 'git clone <your repository>',
  }
}
