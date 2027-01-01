import { Text } from '@blacksmith/ui-kit'
import { AgentTurn } from '../../conversation/components/agent-turn'
import { FlowAskedMessage } from '../../conversation/components/flow-asked-message'
import { PageWidthColumn } from '../../screen/components/layout/page-width-column'
import { subAgentName } from '../../conversation/utils/sub-agent-state'
import type { SubAgentItem } from '../../conversation/utils/timeline-types'
import { timeOfDay } from '../../utils/time-of-day'
import type { PanelSelection } from '../hooks/use-side-panel'
import { continuesTurn } from '../../conversation/utils/continues-turn'

interface Props {
  item: SubAgentItem
  onOpen: (selection: PanelSelection) => void
}

/** A stage agent's part in full: what Flow asked it, then every turn it took, its steps opening as the chat's do. It
 *  keeps to the chat's width in the middle of the tab, as the Test cases tab does. */
export function SubAgentTranscript({ item, onOpen }: Props) {
  const person = { name: subAgentName(item), avatarUrl: null }
  return (
    <PageWidthColumn gap="lg">
      {item.brief && <FlowAskedMessage flow={item.flow} body={item.brief} time={timeOfDay(item.at)} />}
      {item.turns.map((turn, index) => (
        <AgentTurn
          key={turn.id}
          turn={turn}
          person={person}
          isContinued={continuesTurn(item.turns, index)}
          prUrl={null}
          waiting={null}
          selectedId={null}
          onSelect={onOpen}
        />
      ))}
      {item.turns.length === 0 && (
        <Text fontSize="14px" color="ink.muted">
          It has not started yet.
        </Text>
      )}
    </PageWidthColumn>
  )
}
