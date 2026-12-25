import { memo } from 'react'
import type { FlowStep } from '@blacksmith/common'
import { usePreviewSteps } from '../preview-step/preview-steps-context'
import { AnsweredFlowStep } from './answered-flow-step'

interface Props {
  runId: string
  /** The tool call its answer is kept under. */
  callRef: string
  step: FlowStep
  isRunLive: boolean
}

/** A Flow ticket's part written or the ticket moved, drawn as its card inside a code chat; nothing outside one. */
export const FlowStepCard = memo(function FlowStepCard(props: Props) {
  const chat = usePreviewSteps()
  return chat ? <AnsweredFlowStep chat={chat} {...props} /> : null
})
