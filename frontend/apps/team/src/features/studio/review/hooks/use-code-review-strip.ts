import { useChatCodeReview, type ChatTarget } from '@/api/hooks/chat'
import { tallyDesignNotes } from '../../design/utils/design-note-tally'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'

/** The comments on the code as one line of the pull request: how far they have come, and the Reviews tab it opens,
 *  on the code. */
export function useCodeReviewStrip(target: ChatTarget) {
  const { notes } = useChatCodeReview(target)
  return {
    tally: tallyDesignNotes(notes),
    open: useOpenStudioTab(target, 'review', { reviews: 'code' }),
  }
}
