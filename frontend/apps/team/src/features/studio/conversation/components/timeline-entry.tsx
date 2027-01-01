import { memo } from 'react'
import type { RunWaiting } from '../utils/run-waiting'
import type { StudioCast } from '../../run/utils/run-clock/studio-cast'
import type { TimelineItem } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { AgentTurn } from './agent-turn'
import { FlowMoveCard } from './flow-move'
import { OwnerMessage } from './owner-message'
import { PendingMessage } from './pending-message'
import { ReadingRow } from './reading-row'
import { SubAgentCard } from './sub-agent'

/** Sending a message that did not go again, or letting it go. */
export interface Outbox {
  retry: (key: string) => void
  /** Left out where the chat cannot drop a message that did not go. */
  discard?: (key: string) => void
}

interface Props {
  item: TimelineItem
  /** A reply carrying on the one before it, drawn under its name. */
  isContinued: boolean
  cast: StudioCast
  currentUserId: number | null
  prUrl: string | null
  waiting: RunWaiting | null
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
  outbox: Outbox
}

/** One entry of the chat, drawn as what it is. */
export const TimelineEntry = memo(function TimelineEntry({
  item,
  isContinued,
  cast,
  currentUserId,
  prUrl,
  waiting,
  selectedId,
  onSelect,
  outbox,
}: Props) {
  if (item.type === 'pending') {
    return <PendingMessage pending={item.pending} onRetry={outbox.retry} onDiscard={outbox.discard} />
  }
  if (item.type === 'flow-move') return <FlowMoveCard move={item.move} />
  if (item.type === 'sub-agent')
    return <SubAgentCard item={item} isSelected={selectedId === item.id} onSelect={onSelect} />
  if (item.type === 'turn') {
    const person = item.speaker === 'qa' ? cast.qa : cast.teammate
    return (
      <AgentTurn
        turn={item}
        person={person}
        isContinued={isContinued}
        prUrl={prUrl}
        waiting={waiting}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    )
  }
  return (
    <>
      <OwnerMessage message={item.message} isMine={currentUserId !== null && item.message.authorId === currentUserId} />
      {/* Thinking only once its turn has a machine; waiting for one, the turn's card says so. */}
      {item.isWaiting && !waiting && <ReadingRow person={cast.teammate} />}
    </>
  )
})
