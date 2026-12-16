import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { Agent, TaskReviewRound } from '@blacksmith/api'
import { useDutyHolder } from '../agents'
import { useLiveReviews } from '../live'
import { useCurrentProject } from '../hooks'
import { ReviewDrawer } from './review-drawer'
import { ReviewRoundDrawer } from './review-round-drawer'
import { ReviewSet } from './review-set'
import type { TaskHref } from './task-href'

interface ReviewDrawerValue {
  /** The project's reviews, so a surface can ask whether the thing
   *  it is rendering is one of them before offering the way in. */
  reviews: ReviewSet
  /** The staff engineer these reviews belong to. */
  reviewer: Agent | null | undefined
  isLoading: boolean
  open: () => void
  /** One finished pass, opened on its own. A live review answers
   *  "what is it doing?"; a round answers "what did it decide?", and
   *  the two are different panels. */
  openRound: (round: TaskReviewRound) => void
}

const ReviewDrawerContext = createContext<ReviewDrawerValue | null>(null)

interface Props {
  projectId: string
  /** Where a review's ticket opens; each app knows its own route. */
  taskHref: TaskHref
  /** A drawer of the app's own that lists the live reviews among other
   *  work. Given one, `open` opens that and this renders no drawer for
   *  live reviews. */
  host?: { onOpen: () => void; onClose: () => void }
  children: ReactNode
}

/**
 * The review drawer, mounted once for the project and openable from
 * anywhere inside it.
 *
 * It used to belong to the strip that opened it, which was fine while
 * the strip was the only way in. It is not any more: a comment from
 * the reviewer is the other place a reader asks "what is it doing?",
 * and a drawer whose existence depended on a banner's early returns
 * would have been a surface the thread could offer and then fail to
 * produce. Owning it here makes the drawer a fact about the project
 * rather than about one strip.
 *
 * The snapshot lives here too, so the strip and the thread are
 * reading one `ReviewSet` rather than each building their own from
 * the same cache entry and disagreeing on a re-render.
 */
export function ReviewDrawerProvider({ projectId, taskHref, host, children }: Props) {
  const own = useDisclosure()
  const drawer = host ?? own
  const [round, setRound] = useState<TaskReviewRound | null>(null)
  const { project } = useCurrentProject()
  const { reviews: live, isLoading } = useLiveReviews(projectId)
  const reviewer = useDutyHolder('review_pull_requests', projectId)

  // A round and a live review are never both wanted on screen: the
  // reader clicked one thing.
  const closeLive = drawer.onClose
  const openRound = useCallback(
    (next: TaskReviewRound) => {
      closeLive()
      setRound(next)
    },
    [closeLive],
  )

  const reviews = useMemo(() => new ReviewSet(live), [live])

  const value = useMemo(
    () => ({
      reviews,
      reviewer,
      isLoading,
      open: drawer.onOpen,
      openRound,
    }),
    [reviews, reviewer, isLoading, drawer.onOpen, openRound],
  )

  return (
    <ReviewDrawerContext.Provider value={value}>
      {children}
      {!host && (
        <ReviewDrawer
          isOpen={own.isOpen}
          onClose={own.onClose}
          projectId={projectId}
          reviews={reviews}
          reviewer={reviewer}
          repoFullName={project?.repo_full_name}
          taskHref={taskHref}
        />
      )}
      <ReviewRoundDrawer round={round} onClose={() => setRound(null)} />
    </ReviewDrawerContext.Provider>
  )
}

/**
 * Null outside a project — the drawer is a project-scoped surface and
 * the shared thread renders on pages that have no project behind them.
 * Callers treat null as "no review to point at" rather than throwing,
 * so a comment list does not care where it is mounted.
 */
export function useReviewDrawer(): ReviewDrawerValue | null {
  return useContext(ReviewDrawerContext)
}
