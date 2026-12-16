import { useMemo } from 'react'
import type { Agent } from '@blacksmith/api'
import { ReviewSet, useReviewDrawer } from '@blacksmith/common/review-drawer'
import { useAgents } from '@/api/hooks/ai'
import { useLiveActiveRuns } from '@/api/ws-v2'
import { RunSet } from './run-set'
import { WorkSet } from './work-set'

const NO_REVIEWS = new ReviewSet([])

/** The project's runs and reviews, read once for the strip and the drawer. */
export function useWork(projectId: string) {
  const review = useReviewDrawer()
  const { runs: live, isLoading } = useLiveActiveRuns(projectId)
  const { data: agents } = useAgents(projectId)

  const reviews = review?.reviews ?? NO_REVIEWS
  const reviewer = review?.reviewer ?? null
  const runs = useMemo(() => new RunSet(live), [live])
  const work = useMemo(() => new WorkSet(runs, reviews), [runs, reviews])
  // The reviewer joins the roster so a review has a face even when the
  // project's list has not loaded them.
  const teammates = useMemo<Agent[]>(() => {
    const team = (agents as Agent[] | undefined) ?? []
    return reviewer && !team.some((agent) => agent.slug === reviewer.slug) ? [...team, reviewer] : team
  }, [agents, reviewer])

  return { runs, work, teammates, isLoading: isLoading || Boolean(review?.isLoading) }
}
