import type { ProjectSession } from '@blacksmith/api'
import { useChatCodebases } from '@/api/hooks/project-sessions'
import { useCanBuildApps } from '@/features/app-builder'
import { useCurrentProject } from '@/shared/hooks'
import { sessionApps } from '../../utils/session-apps'
import { addableApps } from '../utils/addable-apps'
import { useChatAppEdits } from './use-chat-app-edits'

/** The Studio apps a chat works on beside the repository, and, for the workspace's owners and admins, the apps it could
 *  work on too, as the server lists them, with adding one and taking one off. Worth showing only when there is an app
 *  on it, or one to add. */
export function useChatApps(session: ProjectSession) {
  const { project } = useCurrentProject()
  const canManage = useCanBuildApps(project?.organization ?? '')
  const { data: codebases } = useChatCodebases(canManage ? session.id : '')
  const choices = canManage ? addableApps(codebases ?? []) : []
  const apps = sessionApps(session)
  return {
    apps,
    canManage,
    choices,
    isShown: apps.length > 0 || choices.length > 0,
    ...useChatAppEdits(session.id),
  }
}
