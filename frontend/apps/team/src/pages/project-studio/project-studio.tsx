import { Navigate, useLocation } from 'react-router-dom'
import { STUDIO_CHAT, useStudioPanel } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCloseOverlayRoute, useCurrentProject } from '@/shared/hooks'
import { ProjectStudioFrame, ProjectStudioScreen, StudioChatSkeleton, StudioPlainChatScreen } from './components'
import { useChatsSidebar } from './hooks/use-chats-sidebar'
import { useAddressIntoStudio } from './hooks/use-address-into-studio'
import { useStudioChatRoute } from './hooks/use-studio-chat-route'

/** The codebase studio: the work studio on a chat with a teammate who changes the project's code on the chat's own
 *  branch, with no ticket, named in the path, beside the person's chats, which stay put as it changes, its skeleton
 *  shown until it is known; with none named, the chat the person was last in. A plain chat with the agent, named in
 *  its own path, is shown in its place. Each chat is shown as it was left, its
 *  view kept in the studio store; an address saying how to show it is read in once. For everyone on the project. */
export default function ProjectStudioPage() {
  const { workspaceId, projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const leave = useCloseOverlayRoute(p.build(Path.Project))
  const { search } = useLocation()
  const route = useStudioChatRoute()
  const chats = useStudioPanel(projectId ?? '', STUDIO_CHAT, route)
  const isArriving = useAddressIntoStudio(route.sessionId)
  const sidebar = useChatsSidebar(route.plainChatId ? 'chat' : 'code')

  if (isArriving) return null
  if (!projectId || !workspaceId || !project) return null
  if (!route.sessionId && !route.plainChatId && chats.session) {
    return (
      <Navigate to={{ pathname: p.build(Path.ProjectStudioChat, { sessionId: chats.session.id }), search }} replace />
    )
  }
  return (
    <ProjectStudioFrame projectId={projectId} chats={chats} sidebar={sidebar} isSwitching={route.isSwitching}>
      {route.plainChatId ? (
        <StudioPlainChatScreen
          key={route.plainChatId}
          projectId={projectId}
          chatId={route.plainChatId}
          sidebar={sidebar}
          onLeave={leave}
        />
      ) : chats.session ? (
        <ProjectStudioScreen
          key={chats.session.id}
          projectId={projectId}
          projectName={project.name}
          repoName={project.repo_full_name}
          session={chats.session}
          chats={chats}
          sidebar={sidebar}
          onLeave={leave}
        />
      ) : (
        <StudioChatSkeleton />
      )}
    </ProjectStudioFrame>
  )
}
