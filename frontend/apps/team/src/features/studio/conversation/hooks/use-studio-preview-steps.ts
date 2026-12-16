import { useMemo } from 'react'
import { useEnvironments } from '@blacksmith/common/queries/deployments'
import type { ChatTarget } from '@/api/hooks/chat'
import { useOpenStudioTab } from '../../screen/hooks/use-open-studio-tab'
import type { StudioBranch } from '../../utils/studio-branch'

interface Args {
  projectId: string
  target: ChatTarget
  work: StudioBranch
}

/** What the cards of getting the work showing in Previews read: the chat, its branch, the project's environments (read
 *  once for every card, kept live by its channel), and opening its Previews and Go live tabs. */
export function useStudioPreviewSteps({ projectId, target, work }: Args) {
  const openPreviews = useOpenStudioTab(target, 'design')
  const openGoLive = useOpenStudioTab(target, 'preview')
  const environments = useEnvironments(work.branch ? projectId : undefined).data
  return useMemo(
    () => ({ projectId, target, branch: work.branch, environments, openPreviews, openGoLive }),
    [projectId, target, work.branch, environments, openPreviews, openGoLive],
  )
}

export type StudioPreviewSteps = ReturnType<typeof useStudioPreviewSteps>
