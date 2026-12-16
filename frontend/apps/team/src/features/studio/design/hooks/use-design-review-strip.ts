import { useChatDesignReview, type ChatTarget } from '@/api/hooks/chat'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'
import { tallyDesignNotes } from '../utils/design-note-tally'
import { verdictOf } from '../utils/design-verdict'

/** The design review as one line of the pull request: how far the notes have come, the latest verdict, and the
 *  Reviews tab it opens, on the design notes. */
export function useDesignReviewStrip(target: ChatTarget) {
  const { state } = useChatDesignReview(target)
  const latest = state?.reviews[0] ?? null
  const tally = tallyDesignNotes(state?.notes ?? [])
  return {
    isShown: latest !== null || tally.total > 0,
    verdict: latest ? verdictOf(latest) : null,
    tally,
    open: useOpenStudioTab(target, 'review', { reviews: 'design' }),
  }
}
