import type { RouteObject } from 'react-router-dom'
import { Path } from '@/router/paths'
import { CODEBASE_CHAT_VIEW } from '@/router/chat-views'

/** Loaded by the router before it shows the page, so the agent's panel grows into the studio itself rather than a
 *  placeholder for it. */
const lazyStudio = async () => ({ Component: (await import('./project-studio')).default })

export const projectStudioRoutes: RouteObject[] = [
  // The whole screen, as the Codebase page has it.
  { path: Path.ProjectStudio, lazy: lazyStudio, handle: { hideRail: true, ...CODEBASE_CHAT_VIEW } },
  { path: Path.ProjectStudioChat, lazy: lazyStudio, handle: { hideRail: true, ...CODEBASE_CHAT_VIEW } },
  { path: Path.ProjectStudioChatView, lazy: lazyStudio, handle: { hideRail: true, ...CODEBASE_CHAT_VIEW } },
  { path: Path.ProjectStudioPlainChat, lazy: lazyStudio, handle: { hideRail: true, ...CODEBASE_CHAT_VIEW } },
  { path: Path.ProjectStudioPlainChats, lazy: lazyStudio, handle: { hideRail: true, ...CODEBASE_CHAT_VIEW } },
]
