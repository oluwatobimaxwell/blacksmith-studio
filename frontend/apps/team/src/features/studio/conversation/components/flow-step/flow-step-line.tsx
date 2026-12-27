import { Ban } from 'lucide-react'
import { flowStepText, type FlowStep } from '@blacksmith/common'
import type { FlowStepState } from '../../hooks/use-flow-step'
import { FLOW_STEP_ICONS } from '../../utils/flow-step-icon'

import { RunNote } from '../run-note'

interface Props {
  step: FlowStep
  state: FlowStepState
}

/** The agent moved the ticket, reviewed its draft or handed it back, or tried to: what it did, and why not when Flow
 *  refused. */
export function FlowStepLine({ step, state }: Props) {
  const title = flowStepText(step, state.ok)
  return (
    <RunNote
      icon={state.ok ? FLOW_STEP_ICONS[step.tool] : Ban}
      tone={state.ok ? 'neutral' : 'warning'}
      label={title}
      text={state.refusal ? `${title}: ${state.refusal}` : title}
    />
  )
}
