import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useDeleteProjectChat, useProjectChats, useStartProjectChat } from '@/api/hooks/project-chats'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useStableCallback, useTransitionNavigate } from '@/shared/hooks'
import { chatMatches } from '../utils'
import { usePanelDelete } from './use-panel-delete'

/** The person's plain chats on the project, for the studio's sidebar: narrowed by what is typed; the one the studio
 *  shows, named in its path; opening one or a new one there, and deleting one once confirmed. */
export function useStudioPlainChats(projectId: string) {
  const failed = useFailureToast()
  const { chatId = null } = useParams<{ chatId: string }>()
  const { navigate } = useTransitionNavigate()
  const p = useBuildPath()
  const [query, setQuery] = useState('')
  const list = useProjectChats(projectId)
  const starting = useStartProjectChat(projectId)
  const matches = useMemo(
    () => list.chats.filter((chat) => chatMatches([chat.title || 'New chat'], query)),
    [list.chats, query],
  )
  const open = useStableCallback((id: string) => navigate(p.build(Path.ProjectStudioPlainChat, { chatId: id })))
  return {
    ...list,
    query,
    setQuery,
    matches,
    /** There are chats, but none matches what was typed. */
    isUnmatched: list.chats.length > 0 && matches.length === 0,
    chatId,
    open,
    startNew: () =>
      starting.start({ onSuccess: (chat) => open(chat.id), onError: failed("Couldn't start a new chat") }),
    isStarting: starting.isPending,
    ...usePanelDelete(useDeleteProjectChat(), chatId, () => navigate(p.build(Path.ProjectStudio))),
  }
}

export type StudioPlainChats = ReturnType<typeof useStudioPlainChats>
