import { useMemo, useRef } from 'react'
import { buildSettledTimeline, type TimelineInput } from '../utils/build-timeline'
import { keepUnchanged } from '../utils/keep-unchanged'
import { withLiveTyping } from '../utils/with-live-typing'
import { withPending } from '../utils/with-pending'
import { type TimelineItem } from '../utils/timeline-types'
import type { PendingMessage } from '@/stores'

/**
 * The chat. Rebuilt when a run or a message changes, with every entry
 * that did not change kept as it was drawn; what is being typed goes on the
 * end afterwards, so a word arriving touches only the newest turn. What the
 * developer just sent goes on after that, until the server shows it back.
 */
export function useTimeline({
  runs,
  messages,
  proposals,
  typing,
  pending,
}: TimelineInput & { pending: readonly PendingMessage[] }) {
  const drawn = useRef<readonly TimelineItem[] | null>(null)
  const settled = useMemo(() => {
    drawn.current = keepUnchanged(drawn.current, buildSettledTimeline({ runs, messages, proposals }))
    return drawn.current
  }, [runs, messages, proposals])
  const live = useMemo(() => withLiveTyping(settled, runs, typing), [settled, runs, typing])
  return useMemo(() => withPending(live, pending), [live, pending])
}
