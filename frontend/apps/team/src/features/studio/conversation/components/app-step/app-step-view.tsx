import { Puzzle } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import type { AppStepView as AppStep } from '../../hooks/use-app-step'
import type { TurnItem, WorkBlock } from '../../utils/timeline-types'
import { ToolLines } from '../tool-lines'

interface Props {
  app: AppStep
  turn: TurnItem
  work: WorkBlock
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** One of the chat's apps as a card in the turn: how the work on it stands, the steps in its folder under one line that
 *  follows the step under way, and its code and tab a click away; or, when it was not made, why. */
export function AppStepView({ app, turn, work, isLive, selectedId, onSelect }: Props) {
  const hasActions = Boolean(app.showCode || app.open)
  return (
    <ChatCard
      icon={Puzzle}
      title={app.name}
      status={app.status && <ChatCardStatus {...app.status} />}
      description={
        app.refusal || (
          <Text as="span" fontFamily="mono" fontSize="12px" color="inherit">
            {app.appKey}
          </Text>
        )
      }
      footer={
        hasActions && (
          <>
            {app.showCode && <ChatCardAction onClick={app.showCode}>Show code</ChatCardAction>}
            {app.open && <ChatCardAction onClick={app.open}>Open</ChatCardAction>}
          </>
        )
      }
    >
      {work.steps.length > 0 && (
        <ChatCardRow>
          <ToolLines turn={turn} block={work} isLive={isLive} selectedId={selectedId} onSelect={onSelect} />
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
