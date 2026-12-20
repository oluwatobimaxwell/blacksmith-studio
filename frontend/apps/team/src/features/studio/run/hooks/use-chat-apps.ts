import type { ProjectSession } from '@blacksmith/api'
import { useOrgCapabilities } from '@blacksmith/common/queries/organizations'
import { useChatCodebases } from '@/api/hooks/project-sessions'
import { useCurrentProject } from '@/shared/hooks'
import { addableApps } from '../utils/addable-apps'
import { useChatAppEdits } from './use-chat-app-edits'

/** The Studio apps a chat works on beside the repository, and, for the workspace's owners and admins, the apps it could
 *  work on too, as the server lists them, with adding one and taking one off. */
export function useChatApps(session: ProjectSession) {
  const { project } = useCurrentProject()
  const canManage = useOrgCapabilities(project?.organization ?? '').can('can_manage_apps')
  const { data: codebases } = useChatCodebases(canManage ? session.id : '')
  return {
    apps: session.apps,
    canManage,
    choices: canManage ? addableApps(codebases ?? []) : [],
    ...useChatAppEdits(session.id),
  }
}
