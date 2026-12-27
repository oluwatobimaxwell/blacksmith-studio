import type { ReactNode } from 'react'
import type { ChatTarget } from '@/api/hooks/chat'
import type { StudioBranch } from '../../../utils/studio-branch'
import { useStudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { PreviewStepsContext } from './preview-steps-context'

interface Props {
  projectId: string
  target: ChatTarget
  work: StudioBranch
  children: ReactNode
}

/** The chat and its branch, for the cards of getting the work showing in Previews and of testing it, inside. */
export function PreviewStepsProvider({ projectId, target, work, children }: Props) {
  const previewSteps = useStudioPreviewSteps({ projectId, target, work })
  return <PreviewStepsContext.Provider value={previewSteps}>{children}</PreviewStepsContext.Provider>
}
