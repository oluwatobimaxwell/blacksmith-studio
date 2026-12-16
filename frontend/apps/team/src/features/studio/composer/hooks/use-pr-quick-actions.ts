import { useMemo } from 'react'
import type { PrStatusState } from '../../run/hooks/use-pr-status'
import { gitActions } from '../utils/git-actions'

/** The pull request's own quick actions, which ask before they run, as the details' do: merging, bringing it up to
 *  date, reading GitHub again, and opening it there. Fixing its checks is a skill. */
export function usePrQuickActions(pr: PrStatusState, teammateName: string, prUrl: string | null) {
  return useMemo(
    () =>
      gitActions({
        status: pr.status,
        teammateName,
        handlers: {
          merge: pr.merge.confirm.onOpen,
          bringUpToDate: pr.conflicts.confirm.onOpen,
          refresh: pr.refresh,
          openOnGitHub: () => prUrl && window.open(prUrl, '_blank', 'noopener'),
        },
      }),
    [pr, teammateName, prUrl],
  )
}
