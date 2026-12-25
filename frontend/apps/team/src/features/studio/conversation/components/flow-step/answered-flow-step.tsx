import type { FlowStep } from '@blacksmith/common'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { useFlowStep } from '../../hooks/use-flow-step'
import { FlowDraftStepView } from './flow-draft-step-view'
import { FlowMoveStepLine } from './flow-move-step-line'

interface Props {
  chat: StudioPreviewSteps
  runId: string
  callRef: string
  step: FlowStep
  isRunLive: boolean
}

/** A Flow tool call, its answer read from the chat's session: a part written as the part's card, a move as a line. */
export function AnsweredFlowStep(props: Props) {
  const state = useFlowStep(props)
  if (state.isWaiting) return null
  return props.step.tool === 'write_ticket_draft' ? (
    <FlowDraftStepView step={props.step} state={state} />
  ) : (
    <FlowMoveStepLine step={props.step} state={state} />
  )
}
