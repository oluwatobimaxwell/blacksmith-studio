import { ExternalLink, GitMerge, GitPullRequestArrow, RotateCw } from 'lucide-react'
import type { PrStatus } from '@blacksmith/api'
import { mergeAction } from '../../run/utils/pr-status-copy'
import type { QuickAction } from './quick-action'

interface Handlers {
  merge: () => void
  bringUpToDate: () => void
  refresh: () => void
  openOnGitHub: () => void
}

interface Args {
  status: PrStatus | null
  teammateName: string
  handlers: Handlers
}

const NO_PR = 'No pull request yet'

function mergeBlock(status: PrStatus | null): string | undefined {
  if (!status) return NO_PR
  if (status.status !== 'open') return `The pull request is ${status.status}`
  const action = mergeAction(status)
  if (action === 'merge') return undefined
  if (action === 'checks') return 'Every CI check has to pass first'
  if (action === 'conflicts') return 'Fix the conflicts first'
  if (action === 'behind') return 'Bring the branch up to date first'
  return "GitHub can't merge it yet"
}

/** The studio's own actions on the ticket's pull request, as quick actions: each says why it cannot run when it
 *  cannot, by the same rules the panel's pull request block follows. */
export function gitActions({ status, teammateName, handlers }: Args): QuickAction[] {
  const action = status ? mergeAction(status) : null
  const isBehind = action === 'conflicts' || action === 'behind'
  const base = status?.base_ref || 'the base branch'
  return [
    {
      key: 'git:merge',
      icon: GitMerge,
      title: 'Merge the pull request',
      hint: `Into ${base}, as one squashed commit`,
      group: 'Pull request',
      disabledReason: mergeBlock(status),
      run: handlers.merge,
    },
    {
      key: 'git:update-branch',
      icon: GitPullRequestArrow,
      title: action === 'conflicts' ? 'Fix the conflicts' : 'Bring the branch up to date',
      hint: `${teammateName} merges ${base} in and resolves what conflicts`,
      group: 'Pull request',
      disabledReason: !status ? NO_PR : isBehind ? undefined : `Up to date with ${base}`,
      run: handlers.bringUpToDate,
    },
    {
      key: 'git:refresh',
      icon: RotateCw,
      title: 'Check GitHub again',
      hint: 'Read the checks and whether it can merge',
      group: 'Pull request',
      disabledReason: status ? undefined : NO_PR,
      run: handlers.refresh,
    },
    {
      key: 'git:open',
      icon: ExternalLink,
      title: 'Open on GitHub',
      hint: 'The pull request, in a new tab',
      group: 'Pull request',
      disabledReason: status ? undefined : NO_PR,
      run: handlers.openOnGitHub,
    },
  ]
}
