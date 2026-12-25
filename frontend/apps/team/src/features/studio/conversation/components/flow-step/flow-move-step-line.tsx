import { ArrowRight, Ban } from 'lucide-react'
import { flowStepText, type FlowStep } from '@blacksmith/common'
import type { FlowStepState } from '../../hooks/use-flow-step'

import { RunNote } from '../run-note'

interface Props {
  step: FlowStep
  state: FlowStepState
}

/** The agent moved the ticket, or tried to: where to, and why not when Flow refused. */
export function FlowMoveStepLine({ step, state }: Props) {
  const title = flowStepText(step, state.ok)
  return (
    <RunNote
      icon={state.ok ? ArrowRight : Ban}
      tone={state.ok ? 'neutral' : 'warning'}
      label={title}
      text={state.refusal ? `${title}: ${state.refusal}` : title}
    />
  )
}
