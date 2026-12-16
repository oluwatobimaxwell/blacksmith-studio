import type { ArtifactStep } from '@blacksmith/common'
import { useArtifactView } from '../../hooks/use-artifact-view'
import { ArtifactStepView } from './artifact-step-view'

interface Props {
  projectId: string
  callRef: string
  step: ArtifactStep
  /** What the call answered, carried by the chat with the call; null until it has. */
  answer: string | null
}

/** An artifact a plain chat's agent wrote or changed, its answer carried by the chat itself. */
export function CarriedArtifactStep({ projectId, callRef, step, answer }: Props) {
  const artifact = useArtifactView({ projectId, step, answer: answer ?? '', isWaiting: answer === null })
  return <ArtifactStepView callRef={callRef} artifact={artifact} />
}
