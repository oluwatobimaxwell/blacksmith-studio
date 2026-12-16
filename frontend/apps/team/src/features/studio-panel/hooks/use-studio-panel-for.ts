import { useCurrentProject } from '@/shared/hooks'
import type { StudioPanelKind } from '../utils/studio-panel-kind'
import { usePlainChatPanel } from './use-plain-chat-panel'

/** The panel of one kind for the project open now: whether the person has it, and its plain chat when they do. */
export function useStudioPanelFor(kind: StudioPanelKind) {
  const { projectId = '', project } = useCurrentProject()
  const hasPanel = Boolean(projectId) && (!kind.managersOnly || Boolean(project?.can_manage))
  return {
    projectId,
    hasPanel,
    panel: usePlainChatPanel(hasPanel ? projectId : '', kind),
  }
}
