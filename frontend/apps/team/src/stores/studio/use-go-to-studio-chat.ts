import { useMatch, type NavigateOptions } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStableCallback, useTransitionGo } from '@/shared/hooks'
import { studioActions } from './studio-actions'
import type { StudioView } from './studio-view'

/** Going to a chat in the studio at `path`, its id in `param`, shown as `move` says: from within the studio on that
 *  chat, only the view changes; from anywhere else, the studio opens on the chat (as a transition where the page has
 *  them), its address naming the chat alone. */
export function useGoToStudioChat(
  path: Path.ProjectStudioChat | Path.ProjectStudioPlainChat,
  param: 'sessionId' | 'chatId',
) {
  const navigate = useTransitionGo()
  const p = useBuildPath()
  const here = (useMatch(path)?.params as Record<string, string | undefined> | undefined)?.[param]
  return useStableCallback(
    (chatId: string, move?: (view: StudioView) => Partial<StudioView>, options?: NavigateOptions) => {
      if (move) studioActions.move(chatId, move)
      if (chatId !== here) navigate(p.build(path, { [param]: chatId }), options)
    },
  )
}
