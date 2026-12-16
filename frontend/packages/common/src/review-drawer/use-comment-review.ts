import type { Comment, TaskReviewRound } from '@blacksmith/api'
import type { ActiveReview } from '../github'
import { useTaskReviews } from '../queries/tasks'
import { useReviewDrawer } from './review-drawer-provider'

export type CommentReview =
  { kind: 'live'; review: ActiveReview; open: () => void } | { kind: 'round'; round: TaskReviewRound; open: () => void }

/**
 * How close a round has to land to a comment to be the one it is
 * talking about.
 *
 * TEMPORARY, and the reason is worth knowing before you trust it.
 * Nothing links a comment to a review: `Comment` has no review field,
 * `ReviewRound` has no comment field, and the reviewer posts on a
 * task through the same generic `post_comment` tool every agent uses.
 * So the only thing tying "I've left some notes on the PR" to the
 * pass that produced it is that both were written seconds apart, at
 * the end of the same run.
 *
 * The window is what keeps that from over-reaching. Matching on the
 * author alone would light up every comment the reviewer has ever
 * left, and `Gate.refuse` posts under the same slug — a ticket turned
 * back for a draft PR or an empty diff would get a button pointing at
 * whatever pass happened to come before it. Those refusals happen on
 * a transition rather than at the end of a review, so two minutes is
 * wide enough to catch the real pairing and narrow enough to miss
 * them.
 *
 * Replace this with a real link when the comment can carry a round
 * id. Then this whole heuristic becomes one equality check.
 */
const ROUND_WINDOW_MS = 2 * 60 * 1000

/**
 * The review behind a comment, when there is one.
 *
 * Two things can be behind it, and they are not the same answer. A
 * review of this task running *right now* opens the live drawer,
 * which is the one that says whether it is waiting or reading and
 * lets somebody stop it. A pass that has already landed opens its
 * recorded round instead — the verdict, the reviewer's words and
 * every finding, the same panel the Reviews list opens.
 *
 * Live wins when both are available: a reader who clicks while a pass
 * is in flight is asking what it is doing now, not what the last one
 * concluded.
 *
 * Matched on the reviewer's slug rather than a name: the role is
 * "staff engineer", the persona filling it is configuration, and a
 * hard-coded `lars` would quietly stop matching the day a project
 * gets a different one.
 */
export function useCommentReview(comment: Comment, taskId: string | undefined): CommentReview | null {
  const drawer = useReviewDrawer()
  const reviewerSlug = drawer?.reviewer?.slug
  const isReviewers = !!reviewerSlug && comment.author_agent_slug === reviewerSlug

  const { data: rounds } = useTaskReviews({
    taskId,
    enabled: isReviewers && !!taskId,
  })

  if (!drawer || !isReviewers) return null

  const live = drawer.reviews.forTask(taskId)
  if (live) return { kind: 'live', review: live, open: drawer.open }

  const round = nearestRound(rounds ?? [], comment.created_at)
  if (!round) return null

  return { kind: 'round', round, open: () => drawer.openRound(round) }
}

/** The round written closest to the comment, within the window. */
function nearestRound(rounds: TaskReviewRound[], commentedAt: string): TaskReviewRound | null {
  const at = new Date(commentedAt).getTime()
  if (Number.isNaN(at)) return null

  let best: TaskReviewRound | null = null
  let bestGap = Number.POSITIVE_INFINITY

  for (const round of rounds) {
    const posted = new Date(round.posted_at).getTime()
    if (Number.isNaN(posted)) continue
    const gap = Math.abs(posted - at)
    if (gap <= ROUND_WINDOW_MS && gap < bestGap) {
      best = round
      bestGap = gap
    }
  }
  return best
}
