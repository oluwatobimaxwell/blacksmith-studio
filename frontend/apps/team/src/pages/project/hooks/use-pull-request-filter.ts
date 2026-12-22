import { useMemo } from 'react'
import { useStateParam } from '@/shared/hooks'
import { pullRequestFilters, type OpenPullRequest } from '../utils'

/** Which step of the review road the list is narrowed to, kept in the address; none shows them all. */
export function usePullRequestFilter(pullRequests: OpenPullRequest[]) {
  const [selected, setSelected] = useStateParam<string>('review', '')
  const shown = useMemo(
    () => (selected ? pullRequests.filter((pr) => pr.state === selected) : pullRequests),
    [pullRequests, selected],
  )
  return {
    options: useMemo(() => pullRequestFilters(pullRequests), [pullRequests]),
    selected,
    pick: setSelected,
    shown,
  }
}
