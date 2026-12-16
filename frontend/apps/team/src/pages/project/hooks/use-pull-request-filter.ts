import { useMemo } from 'react'
import { useStateParam } from '@/shared/hooks'
import type { PullRequestState } from '@/shared/utils/pull-request-look'
import type { OpenPullRequest } from '../utils'

/** Which step of the review pipeline the list is narrowed to, kept in the address; picking it again shows them all. */
export function usePullRequestFilter(pullRequests: OpenPullRequest[]) {
  const [selected, setSelected] = useStateParam<string>('review', '')
  const shown = useMemo(
    () => (selected ? pullRequests.filter((pr) => pr.state === selected) : pullRequests),
    [pullRequests, selected],
  )
  return {
    selected: (selected || null) as PullRequestState | null,
    toggle: (state: PullRequestState) => setSelected(selected === state ? '' : state),
    shown,
  }
}
