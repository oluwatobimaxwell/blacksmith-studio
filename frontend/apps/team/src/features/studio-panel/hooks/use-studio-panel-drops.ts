import type { PlainChatPanel } from './use-plain-chat-panel'
import { usePanelTaskDrop } from './use-panel-task-drop'
import { usePlainChatAttached } from './use-plain-chat-attached'

/** What the panel takes when dropped on it: a ticket, to work in a new studio chat, and threats and docs, to wait
 *  above the chat's box. */
export function useStudioPanelDrops(projectId: string, panel: PlainChatPanel) {
  return {
    task: usePanelTaskDrop(projectId, panel.open),
    attached: usePlainChatAttached(projectId),
  }
}

export type StudioPanelDrops = ReturnType<typeof useStudioPanelDrops>
