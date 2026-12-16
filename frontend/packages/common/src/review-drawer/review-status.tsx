import { CircleSlash, Clock } from 'lucide-react'
import { LiveDot } from '@blacksmith/ui-kit'
import type { ReviewState } from '../github'

interface StateCopy {
  /** The drawer has a line to itself and says the whole thing. */
  label: string
  /** The comment header is borrowing room from a name and a
   *  timestamp, so it gets the one word that distinguishes the
   *  states rather than the sentence. */
  short: string
  detail: string
}

/** What each state means, in the reader's terms rather than ours. */
export const REVIEW_STATE_COPY: Record<ReviewState, StateCopy> = {
  queued: {
    label: 'Waiting to start',
    short: 'Queued',
    detail: 'Another review has the codebase. This one starts when it frees up.',
  },
  reviewing: {
    label: 'Reading the change',
    short: 'Reading',
    detail: 'Going through the diff against what the ticket asked for.',
  },
  cancelled: {
    label: 'Stopping',
    short: 'Stopping',
    detail: 'Nothing will be posted to the pull request.',
  },
}

/**
 * The mark that carries the state, wherever the state is shown.
 *
 * Reviewing gets the working dot — it is the
 * app's word for "this is happening right now", and swapping it for
 * a glyph here would have said something quieter than the truth. The
 * other two borrow from the surfaces that already drew them: the
 * strip's `CircleSlash` for a review on its way out, and a clock for
 * the one state that is purely waiting.
 *
 * Queued and cancelled used to render no icon at all, which left the
 * drawer's rows looking like the same state with different words.
 */
export function ReviewStateIcon({ state }: { state: ReviewState }) {
  if (state === 'reviewing') {
    return <LiveDot intent="working" />
  }
  if (state === 'cancelled') {
    return <CircleSlash size={13} aria-hidden />
  }
  return <Clock size={13} aria-hidden />
}
