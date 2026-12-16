import { FloatingDraggable } from '@blacksmith/ui-kit'
import { AssistantPanelLauncher, LAUNCHER_POSITION_KEY } from '@blacksmith/common/assistant-panel'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { PANEL_DROP_LABEL } from '../utils/panel-keys'
import { PanelDropZone, type PanelDrop } from './panel-drop-zone'

interface Props {
  panel: PlainChatPanel
  /** A ticket dropped on it. */
  drop: PanelDrop
}

/** The pill floating over the page while the panel is closed, that opens it: dragged anywhere over the page, starting
 *  at its bottom right, and taking a ticket dropped on it. */
export function StudioPanelLauncher({ panel, drop }: Props) {
  return (
    <FloatingDraggable positionKey={LAUNCHER_POSITION_KEY}>
      <PanelDropZone drop={drop} label={PANEL_DROP_LABEL}>
        <AssistantPanelLauncher name={THE_AGENT.name} avatarUrl={THE_AGENT.avatarUrl} onOpen={panel.open} />
      </PanelDropZone>
    </FloatingDraggable>
  )
}
