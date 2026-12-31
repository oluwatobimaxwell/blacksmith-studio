import { Puzzle } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import type { AppStepView as AppStep } from '../../hooks/use-app-step'
import type { TurnItem, WorkBlock } from '../../utils/timeline-types'
import { PublishAppButton } from '@/features/app-builder'
import { ToolLines } from '../tool-lines'
import { appLogoOr } from '../../../apps/utils/app-icon'

interface Props {
  app: AppStep
  turn: TurnItem
  work: WorkBlock
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** One of the chat's apps as a card in the turn: how the work on it stands, the steps in its folder under one line that
 *  follows the step under way, its code and tab a click away, and Publish where the agent offered it; or, when it was
 *  not made, why. */
export function AppStepView({ app, turn, work, isLive, selectedId, onSelect }: Props) {
  const hasActions = Boolean(app.showCode || app.open || app.publish)
  return (
    <ChatCard
      icon={appLogoOr(app.logoUrl, <Puzzle size={13} aria-hidden />)}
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
            {app.publish && (
              <PublishAppButton
                {...app.publish}
                trigger={(open) => <ChatCardAction onClick={open}>Publish</ChatCardAction>}
              />
            )}
          </>
        )
      }
    >
      {app.isPublishForAdmins && (
        <ChatCardRow>
          <Text fontSize="12.5px" color="ink.muted">
            An owner or admin can publish it, here or from the Apps page.
          </Text>
        </ChatCardRow>
      )}
      {work.steps.length > 0 && (
        <ChatCardRow>
          <ToolLines turn={turn} block={work} isLive={isLive} selectedId={selectedId} onSelect={onSelect} />
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
