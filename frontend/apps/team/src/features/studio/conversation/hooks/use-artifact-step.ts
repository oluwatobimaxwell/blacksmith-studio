import type { ArtifactStep } from '@blacksmith/common'
import type { StudioPreviewSteps } from './use-studio-preview-steps'
import { useArtifactView } from './use-artifact-view'
import { useToolAnswer } from './use-tool-answer'

interface Args {
  chat: StudioPreviewSteps
  runId: string
  callRef: string
  step: ArtifactStep
  isRunLive: boolean
}

/** An artifact a code chat's agent wrote or changed, from the answer its session kept for the call. */
export function useArtifactStep({ chat, runId, callRef, step, isRunLive }: Args) {
  const { text, isWaiting } = useToolAnswer({
    projectId: chat.projectId,
    target: chat.target,
    runId,
    ref: callRef,
    isRunLive,
  })
  return useArtifactView({ projectId: chat.projectId, step, answer: text, isWaiting })
}
