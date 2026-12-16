import { ListChecks } from 'lucide-react'
import type { PresentedPlan, QuestionAnswer } from '@blacksmith/common'
import { ChatCard, ChatCardRow, ChatCardStatus, Text } from '@blacksmith/ui-kit'
import { planDecisionStatus } from '../../utils/plan-decision-status'
import { PlanText } from './plan-text'

interface Props {
  plan: PresentedPlan
  /** Null while nobody has decided, on a reply that ended first. */
  decision: QuestionAnswer | null
}

/** A plan the teammate presented, once it is settled: approved, sent back with what to change, or skipped. */
export function DecidedPlanCard({ plan, decision }: Props) {
  const status = planDecisionStatus(decision)
  return (
    <ChatCard
      icon={ListChecks}
      title="Plan"
      isWide
      status={status && <ChatCardStatus label={status.label} intent={status.intent} />}
    >
      <PlanText plan={plan.plan} />
      {decision?.note && (
        <ChatCardRow>
          <Text fontSize="12.5px" color="ink.muted">
            You asked: {decision.note}
          </Text>
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
