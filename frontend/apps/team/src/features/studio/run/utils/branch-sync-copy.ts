import pluralize from 'pluralize'
import type { BranchSync } from '@blacksmith/api'

/** The colour each tone is said in. */
export const BRANCH_SYNC_TONE_COLOR = { ok: 'ink.muted', warning: 'warning', danger: 'danger' } as const

export interface BranchSyncCopy {
  text: string
  tone: 'ok' | 'warning' | 'danger'
  /** Syncing would change something. */
  canSync: boolean
}

/** What the machine's line says about its branch against GitHub; null with nothing to say: no machine running, not
 *  read yet, or a machine not on the ticket's branch yet. */
export function branchSyncCopy(sync: BranchSync | null): BranchSyncCopy | null {
  const state = sync?.sandbox_id ? sync.state : null
  if (sync?.error) return { text: sync.error, tone: 'danger', canSync: true }
  if (!state?.on_branch) return null
  const unanswered = state.fetched ? '' : " (GitHub didn't answer)"
  if (!state.on_github) return { text: 'Not on GitHub yet', tone: 'warning', canSync: true }
  if (state.ahead && state.behind) {
    return { text: `The agent computer and GitHub have both moved on${unanswered}`, tone: 'warning', canSync: false }
  }
  const parts = [
    state.uncommitted ? `${pluralize('file', state.uncommitted, true)} not committed` : '',
    state.ahead ? `${pluralize('commit', state.ahead, true)} not on GitHub` : '',
    state.behind ? `GitHub has ${pluralize('commit', state.behind, true)} more` : '',
  ].filter(Boolean)
  if (parts.length === 0) return { text: `In step with GitHub${unanswered}`, tone: 'ok', canSync: false }
  return { text: `${parts.join(' · ')}${unanswered}`, tone: 'warning', canSync: true }
}
