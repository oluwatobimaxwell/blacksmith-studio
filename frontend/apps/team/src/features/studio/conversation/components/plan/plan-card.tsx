import { memo } from 'react'
import type { PresentedPlan } from '@blacksmith/common'
import { useQuestions } from '../question/questions-context'
import { DecidedPlanCard } from './decided-plan-card'
import { OpenPlanCard } from './open-plan-card'

interface Props {
  /** The `ExitPlanMode` call it is. */
  planRef: string
  plan: PresentedPlan
}

/** A plan the teammate presented after planning under `/plan`: decided on here while its reply waits, and showing the
 *  decision after. */
export const PlanCard = memo(function PlanCard({ planRef, plan }: Props) {
  const questions = useQuestions()
  if (questions.isOpen(planRef)) return <OpenPlanCard planRef={planRef} plan={plan} />
  return <DecidedPlanCard plan={plan} decision={questions.answers[planRef] ?? null} />
})
