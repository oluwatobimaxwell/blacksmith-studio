import { ListChecks } from 'lucide-react'
import type { PresentedPlan, QuestionAnswer } from '@blacksmith/common'
import { ChatStep, Text } from '@blacksmith/ui-kit'
import { planDecisionStatus } from '../../utils/plan-decision-status'
import { PlanText } from './plan-text'

interface Props {
  plan: PresentedPlan
  /** Null while nobody has decided, on a reply that ended first. */
  decision: QuestionAnswer | null
}

/** A plan the teammate presented, once it is settled, as a line saying how: approved, sent back, or skipped; opened,
 *  the plan and what you asked to change. */
export function DecidedPlanCard({ plan, decision }: Props) {
  const status = planDecisionStatus(decision)
  return (
    <ChatStep icon={ListChecks} title="The plan" standing={status}>
      <PlanText plan={plan.plan} />
      {decision?.note && (
        <Text fontSize="12.5px" color="ink.muted">
          You asked: {decision.note}
        </Text>
      )}
    </ChatStep>
  )
}
