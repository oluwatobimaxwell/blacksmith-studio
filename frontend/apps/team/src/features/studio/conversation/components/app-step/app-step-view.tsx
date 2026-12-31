import { Puzzle } from 'lucide-react'
import { ChatStep, ChatStepAction, Text } from '@blacksmith/ui-kit'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import type { AppStepView as AppStep } from '../../hooks/use-app-step'
import type { TurnItem, WorkBlock } from '../../utils/timeline-types'
import { PublishAppButton } from '@/features/app-builder'
import { ToolStepList } from '../tool-step-list'
import { foldLabel } from '../../utils/fold-label'
import { appLogoOr } from '../../../apps/utils/app-icon'

interface Props {
  app: AppStep
  turn: TurnItem
  work: WorkBlock
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** One of the chat's apps as a line in the turn: its icon and name, what the work on it did or the step under way,
 *  and how it stands when that matters; opened, each step in its folder. Its code and tab are on hover, Publish stays
 *  in view where the agent offered it; when it was not made, why. */
export function AppStepView({ app, turn, work, isLive, selectedId, onSelect }: Props) {
  const hasSteps = work.steps.length > 0
  return (
    <ChatStep
      icon={appLogoOr(app.logoUrl, <Puzzle size={13} aria-hidden />)}
      title={
        <Text as="span" color="ink">
          {app.name}
        </Text>
      }
      detail={hasSteps ? foldLabel(work.steps, isLive) : undefined}
      standing={app.status}
      status={
        app.publish && (
          <PublishAppButton
            {...app.publish}
            trigger={(open) => <ChatStepAction onClick={open}>Publish</ChatStepAction>}
          />
        )
      }
      isOpenAtFirst={Boolean(app.refusal)}
      actions={[
        app.showCode && (
          <ChatStepAction key="code" onClick={app.showCode}>
            Code
          </ChatStepAction>
        ),
        app.open && (
          <ChatStepAction key="open" onClick={app.open}>
            Open
          </ChatStepAction>
        ),
      ]}
    >
      {app.refusal && (
        <Text fontSize="12.5px" color="danger">
          {app.refusal}
        </Text>
      )}
      {app.isPublishForAdmins && (
        <Text fontSize="12.5px" color="ink.muted">
          An owner or admin can publish it, here or from the Apps page.
        </Text>
      )}
      {hasSteps && (
        <ToolStepList turn={turn} block={work} isLive={isLive} selectedId={selectedId} onSelect={onSelect} />
      )}
    </ChatStep>
  )
}
