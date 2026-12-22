import { Navigate } from 'react-router-dom'
import { StudioChatSkeleton, useStudioShell } from '@/features/studio-shell'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCloseOverlayRoute, useCurrentProject } from '@/shared/hooks'
import { useStudioHistory } from '@/stores'
import { ProjectStudioScreen, StudioPlainChatScreen } from './components'
import { useAddressIntoStudio } from './hooks/use-address-into-studio'
import { useShownPlainChat } from './hooks/use-shown-plain-chat'

/** The codebase studio: the work studio on a chat with a teammate who changes the project's code on the chat's own
 *  branch, with no ticket, named in the path, beside the project's sidebar, its skeleton shown until it is known; with
 *  none named, a new chat, made on its first message. A plain chat with the agent, named in its own path, or a new one
 *  at `/studio/chats`, is shown in its place. Each chat is shown as it was left, its view kept in the studio store; an
 *  address saying how to show it is read in once. For everyone on the project. */
export default function ProjectStudioPage() {
  const { workspaceId, projectId, project } = useCurrentProject()
  const p = useBuildPath()
  const leave = useCloseOverlayRoute(p.build(Path.Project))
  const { route, chats, sidebar } = useStudioShell()
  const plainChatId = useShownPlainChat(projectId ?? '', route)
  const isArriving = useAddressIntoStudio(route.sessionId)
  useStudioHistory(plainChatId ?? chats.session?.id ?? '')

  if (isArriving) return null
  if (!projectId || !workspaceId || !project) return null
  if (!plainChatId && chats.isGone) return <Navigate to={p.build(Path.ProjectStudio)} replace />
  if (plainChatId) {
    return (
      <StudioPlainChatScreen
        key={plainChatId}
        projectId={projectId}
        chatId={plainChatId}
        sidebar={sidebar}
        onLeave={leave}
      />
    )
  }
  if (!chats.session) return <StudioChatSkeleton />
  return (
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
  )
}
