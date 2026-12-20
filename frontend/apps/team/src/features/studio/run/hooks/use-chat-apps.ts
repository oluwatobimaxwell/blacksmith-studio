import type { ProjectSession } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useOrgCapabilities } from '@blacksmith/common/queries/organizations'
import { useWorkspaceApps } from '@/api/hooks/apps'
import { useChatAppsChange } from '@/api/hooks/project-sessions'
import { useCurrentProject } from '@/shared/hooks'
import { chatAppChoices } from '../utils/chat-app-choices'

/** The Studio apps a chat works on beside the repository, and, for the workspace's owners and admins, the apps it could
 *  work on too, with adding one and taking one off. */
export function useChatApps(session: ProjectSession) {
  const { project } = useCurrentProject()
  const workspaceId = project?.organization ?? ''
  const canManage = useOrgCapabilities(workspaceId).can('can_manage_apps')
  const { data: installations } = useWorkspaceApps(canManage ? workspaceId : '')
  const change = useChatAppsChange(session.id)
  const refused = useFailureToast()
  return {
    apps: session.apps,
    canManage,
    choices: canManage ? chatAppChoices(installations ?? [], session.apps) : [],
    isPending: change.isPending,
    add: (appId: string) => change.add(appId, { onError: refused('App not added') }),
    remove: (appId: string) => change.remove(appId, { onError: refused('App not removed') }),
  }
}
