import type { ArtifactStep } from '@blacksmith/common'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { useArtifactStep } from '../../hooks/use-artifact-step'
import { ArtifactStepView } from './artifact-step-view'

interface Props {
  chat: StudioPreviewSteps
  runId: string
  callRef: string
  step: ArtifactStep
  isRunLive: boolean
}

/** An artifact a code chat's agent wrote or changed, its answer read from the session. */
export function AnsweredArtifactStep(props: Props) {
  return <ArtifactStepView callRef={props.callRef} artifact={useArtifactStep(props)} />
}
