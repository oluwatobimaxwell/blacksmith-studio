import { useMemo, useRef } from 'react'
import { buildSettledTimeline, type TimelineInput } from '../utils/build-timeline'
import { keepUnchanged } from '../utils/keep-unchanged'
import { withLiveTyping } from '../utils/with-live-typing'
import { withPending } from '../utils/with-pending'
import { withFlowMoves } from '../utils/with-flow-moves'
import { withSubAgents } from '../utils/with-sub-agents'
import { type TimelineItem } from '../utils/timeline-types'
import type { FlowTicketMove } from '@blacksmith/api'
import type { PendingMessage } from '@/stores'

const NO_MOVES: readonly FlowTicketMove[] = []

/**
 * The chat. Rebuilt when a run or a message changes, with every entry
 * that did not change kept as it was drawn; what is being typed goes on the
 * end afterwards, so a word arriving touches only the newest turn. What the
 * developer just sent goes on after that, until the server shows it back. On Flow, each stage agent's part is one
 * entry, and its tickets' moves are placed where they happened.
 */
export function useTimeline({
  runs,
  messages,
  proposals,
  typing,
  pending,
  moves = NO_MOVES,
}: TimelineInput & { pending: readonly PendingMessage[]; moves?: readonly FlowTicketMove[] }) {
  const drawn = useRef<readonly TimelineItem[] | null>(null)
  const settled = useMemo(() => {
    drawn.current = keepUnchanged(drawn.current, buildSettledTimeline({ runs, messages, proposals }))
    return drawn.current
  }, [runs, messages, proposals])
  const live = useMemo(() => withSubAgents(withLiveTyping(settled, runs, typing)), [settled, runs, typing])
  const lived = useMemo(() => withFlowMoves(live, moves), [live, moves])
  return useMemo(() => withPending(lived, pending), [lived, pending])
}
