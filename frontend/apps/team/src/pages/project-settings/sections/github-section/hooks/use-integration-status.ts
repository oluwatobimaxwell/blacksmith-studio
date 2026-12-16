import type { Project } from '@blacksmith/api'

export type CheckStatus = 'ok' | 'fail'

export interface IntegrationCheck {
  key: 'app'
  label: string
  description: string
  status: CheckStatus
}

export interface UseIntegrationStatusResult {
  checks: IntegrationCheck[]
  isComplete: boolean
}

interface UseIntegrationStatusArgs {
  project: Project
  /** The live `app.installed` flag from `useGithubConnectionStatus`.
   *  The App row reads this directly so the checklist stays in
   *  lockstep with the ConnectionCard above. */
  appInstalled: boolean
}

/**
 * Backs the integration checklist on the GitHub settings page.
 *
 * Just one check now: is the App installed on the repo? The old
 * reviewer-workflow probe went away with the ceremony (the reviewer
 * runs backend-side and doesn't need a committed workflow file).
 * The App still has to be installed so the backend can mint
 * installation tokens.
 */
export function useIntegrationStatus({
  project: _project,
  appInstalled,
}: UseIntegrationStatusArgs): UseIntegrationStatusResult {
  return {
    checks: [
      {
        key: 'app',
        label: 'GitHub App installed',
        description: 'The reviewer App has access to the repo.',
        status: appInstalled ? 'ok' : 'fail',
      },
    ],
    isComplete: appInstalled,
  }
}
