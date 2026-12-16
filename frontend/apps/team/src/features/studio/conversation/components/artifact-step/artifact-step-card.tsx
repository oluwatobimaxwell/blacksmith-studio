import { memo } from 'react'
import type { ArtifactStep } from '@blacksmith/common'
import { useChatTools } from '../chat-tools-context'
import { usePreviewSteps } from '../preview-step/preview-steps-context'
import { AnsweredArtifactStep } from './answered-artifact-step'
import { CarriedArtifactStep } from './carried-artifact-step'

interface Props {
  runId: string
  /** The tool call its answer is kept under. */
  callRef: string
  step: ArtifactStep
  isRunLive: boolean
  /** What the call answered, when the chat carries it with the call: null until it has. */
  answer?: string | null
}

/** An artifact the agent wrote or changed, drawn as its card: its answer from the chat when it carries it, from the
 *  code chat's session otherwise; nothing outside a chat. */
export const ArtifactStepCard = memo(function ArtifactStepCard({ answer, ...props }: Props) {
  const chat = usePreviewSteps()
  const tools = useChatTools()
  if (answer !== undefined && tools) {
    return <CarriedArtifactStep projectId={tools.projectId} callRef={props.callRef} step={props.step} answer={answer} />
  }
  return chat ? <AnsweredArtifactStep chat={chat} {...props} /> : null
})
