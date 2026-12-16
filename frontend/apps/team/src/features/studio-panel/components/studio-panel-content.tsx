import type { StudioPanelDrops } from '../hooks/use-studio-panel-drops'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { mergedDrops } from '../utils/merged-drops'
import { PANEL_DROP_LABEL } from '../utils/panel-keys'
import { PanelDropZone } from './panel-drop-zone'
import { PlainChatBody } from './plain-chat-body'
import { PlainChatHistory } from './plain-chat-history'
import { StudioPanelDeleteConfirm } from './studio-panel-delete-confirm'
import { TaskDropConfirm } from './task-drop-confirm'

interface Props {
  projectId: string
  panel: PlainChatPanel
  drops: StudioPanelDrops
}

/** What the open panel shows: the plain chat or its history, taking what is dropped on it; a ticket dropped is
 *  confirmed over the chat. */
export function StudioPanelContent({ projectId, panel, drops }: Props) {
  const { task, attached } = drops
  return (
    <>
      <PanelDropZone drop={mergedDrops([task, attached.drop])} label={PANEL_DROP_LABEL}>
        {panel.history.isOpen ? (
          <PlainChatHistory panel={panel} />
        ) : (
          <PlainChatBody projectId={projectId} panel={panel} attached={attached} />
        )}
        {task.droppedId && <TaskDropConfirm key={task.droppedId} projectId={projectId} drop={task} />}
      </PanelDropZone>
      <StudioPanelDeleteConfirm chats={panel} description="Everything said in it goes, for good." />
    </>
  )
}
