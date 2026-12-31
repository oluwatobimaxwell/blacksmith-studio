import type { RunConnector } from '@blacksmith/api'
import { useProjectConnectors } from '@/api/hooks/connectors'
import { useConnectorAccount } from '@/features/connectors'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { chatConnectors } from '../utils/chat-connectors'

/** The connectors this chat's teammate can call: the open session's, or with none open the project's. And where to
 *  change them, for someone who can. */
export function useChatConnectors(projectId: string, session: readonly RunConnector[] | null) {
  const { project } = useCurrentProject()
  const p = useBuildPath()
  const query = useProjectConnectors(projectId)
  return {
    connectors: chatConnectors(query.data ?? [], session),
    account: useConnectorAccount(projectId),
    settingsHref: project?.can_manage ? p.build(Path.ProjectSettingsConnectors) : null,
  }
}
