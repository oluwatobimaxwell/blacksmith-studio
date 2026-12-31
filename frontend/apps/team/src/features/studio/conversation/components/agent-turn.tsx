import { memo } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text, TypingIndicator, WorkingAvatar } from '@blacksmith/ui-kit'
import { agentMarkSrc } from '@/shared/utils/agent-mark-src'
import { timeOfDay } from '../../utils/time-of-day'
import { type RunWaiting } from '../utils/run-waiting'
import { type StudioPerson } from '../../run/utils/run-clock/studio-cast'
import { type TurnItem } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { SetupLine } from './setup-line'
import { WaitingCard } from './waiting-card'
import { TurnSegmentsView } from './turn-segments-view'

interface Props {
  turn: TurnItem
  person: StudioPerson
  /** It carries on the reply before it: no name of its own, drawn close under that one. */
  isContinued: boolean
  prUrl: string | null
  /** Why the session asked for has not started, or null. */
  waiting: RunWaiting | null
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/**
 * One reply of the teammate's, as the CLI shows it: what it said in full,
 * the tool calls between as compact lines, and what it came to. Only the
 * latest part of a run is where the session is now.
 */
export const AgentTurn = memo(function AgentTurn({
  turn,
  person,
  isContinued,
  prUrl,
  waiting,
  selectedId,
  onSelect,
}: Props) {
  const isSetup = turn.isLatest && (turn.status === 'queued' || turn.status === 'setting-up')
  const isWorking = turn.isLatest && turn.status === 'replying'
  const last = turn.blocks[turn.blocks.length - 1]
  const liveId = isWorking && (last?.type === 'work' || last?.type === 'app') ? last.id : null
  const isTyping = last?.type === 'prose' && last.isTyping
  // The face moves while the agent is at it, setting up included, and stays still while it waits for a machine.
  const isAtIt = isWorking || (turn.isLatest && turn.status === 'setting-up')

  return (
    <Flex as="article" direction="column" gap="sm" minW={0} mt={isContinued ? '-8px' : undefined}>
      {!isContinued && (
        <Flex align="center" gap="sm" title={timeOfDay(turn.at)}>
          <WorkingAvatar
            name={person.name}
            src={agentMarkSrc(person.avatarUrl ?? undefined, isAtIt)}
            size="xs"
            isWorking={isAtIt}
          />
          <Text fontSize="12.5px" fontWeight={600} color="ink">
            {person.name}
          </Text>
          <Text fontSize="11.5px" color="ink.faint">
            {timeOfDay(turn.at)}
          </Text>
        </Flex>
      )}
      <Flex direction="column" gap="md" minW={0}>
        {isSetup && (turn.status === 'queued' && waiting ? <WaitingCard waiting={waiting} /> : <SetupLine />)}
        <TurnSegmentsView
          turn={turn}
          liveId={liveId}
          teammateName={person.name}
          prUrl={prUrl}
          selectedId={selectedId}
          onSelect={onSelect}
        />
        {isWorking && !liveId && !isTyping && <TypingIndicator size="sm" />}
      </Flex>
    </Flex>
  )
})
