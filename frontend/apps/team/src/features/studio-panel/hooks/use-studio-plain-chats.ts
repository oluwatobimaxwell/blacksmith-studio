import { useParams } from 'react-router-dom'
import { useDeleteProjectChat, useProjectChats } from '@/api/hooks/project-chats'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStableCallback, useTransitionNavigate } from '@/shared/hooks'
import { usePanelDelete } from './use-panel-delete'

/** The person's plain chats on the project, for the studio's sidebar: the one the studio shows, named in its path; opening one or the new one there, and deleting one once confirmed. */
export function useStudioPlainChats(projectId: string) {
  const { chatId = null } = useParams<{ chatId: string }>()
  const { navigate } = useTransitionNavigate()
  const p = useBuildPath()
  const list = useProjectChats(projectId)
  const open = useStableCallback((id: string) => navigate(p.build(Path.ProjectStudioPlainChat, { chatId: id })))
  return {
    ...list,
    chatId,
    open,
    /** The project's new plain chat, made on its first message. */
    startNew: () => navigate(p.build(Path.ProjectStudioPlainChats)),
    ...usePanelDelete(useDeleteProjectChat(), chatId, () => navigate(p.build(Path.ProjectStudio))),
  }
}

export type StudioPlainChats = ReturnType<typeof useStudioPlainChats>
