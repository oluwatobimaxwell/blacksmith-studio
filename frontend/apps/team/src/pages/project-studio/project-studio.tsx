import { Navigate } from 'react-router-dom'
import { STUDIO_CHAT, useStudioPanel } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCloseOverlayRoute, useCurrentProject } from '@/shared/hooks'
import { ProjectStudioFrame, ProjectStudioScreen, StudioChatSkeleton, StudioPlainChatScreen } from './components'
import { useChatsSidebar } from './hooks/use-chats-sidebar'
import { useAddressIntoStudio } from './hooks/use-address-into-studio'
import { useShownPlainChat } from './hooks/use-shown-plain-chat'
import { useStudioChatRoute } from './hooks/use-studio-chat-route'

/** The codebase studio: the work studio on a chat with a teammate who changes the project's code on the chat's own
 *  branch, with no ticket, named in the path, beside the person's chats, which stay put as it changes, its skeleton
 *  shown until it is known; with none named, a new chat, made on its first message. A plain chat with the agent, named in
 *  its own path, or a new one at `/studio/chats`, is shown in its place. Each chat is shown as it was left, its
 *  view kept in the studio store; an address saying how to show it is read in once. For everyone on the project. */
export default function ProjectStudioPage() {
  const { workspaceId, projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const leave = useCloseOverlayRoute(p.build(Path.Project))
  const route = useStudioChatRoute()
  const chats = useStudioPanel(projectId ?? '', STUDIO_CHAT, route)
  const plainChatId = useShownPlainChat(projectId ?? '', route)
  const isArriving = useAddressIntoStudio(route.sessionId)
  const sidebar = useChatsSidebar(route.plainChatId || route.isNewPlainChat ? 'chat' : 'code')

  if (isArriving) return null
  if (!projectId || !workspaceId || !project) return null
  if (!plainChatId && chats.isGone) return <Navigate to={p.build(Path.ProjectStudio)} replace />
  return (
    <ProjectStudioFrame projectId={projectId} chats={chats} sidebar={sidebar} isSwitching={route.isSwitching}>
      {plainChatId ? (
        <StudioPlainChatScreen
          key={plainChatId}
          projectId={projectId}
          chatId={plainChatId}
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
