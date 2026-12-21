import { STUDIO_CHAT, useStudioPanel } from '@/features/studio-panel'
import { shownChatsArea } from '../utils/shown-chats-area'
import { useChatsSidebar } from './use-chats-sidebar'
import { useStudioChatRoute } from './use-studio-chat-route'

/** What the shell keeps across a project's pages: the studio's chat named in the path, the person's chats, and the
 *  sidebar listing them. */
export function useStudioShellState(projectId: string) {
  const route = useStudioChatRoute()
  const chats = useStudioPanel(projectId, STUDIO_CHAT, route)
  const sidebar = useChatsSidebar(shownChatsArea(route))
  return { projectId, route, chats, sidebar }
}

export type StudioShellState = ReturnType<typeof useStudioShellState>
