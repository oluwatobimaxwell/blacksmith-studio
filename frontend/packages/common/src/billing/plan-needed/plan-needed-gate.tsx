import type { ReactNode } from 'react'
import { PlanNeededCard } from './plan-needed-card'
import { planNeededCopy } from './plan-needed-copy'
import { usePlanNeededHrefs } from './use-plan-needed-hrefs'
import { useWriteBlock } from './use-write-block'

export interface PlanNeededGateProps {
  workspaceId: string | undefined
  /** What the gated part does, said after "to": "invite somebody new". */
  action?: string
  /** The host's billing pages; the app's own (`usePlanNeededHrefs`) when left out. */
  plansHref?: string
  paymentHref?: string
  children: ReactNode
}

/** Wraps a form for something the plan defines, such as inviting
 *  people into its seats. An ended trial or an overdue payment shows the
 *  plan-needed card in its place; anything else goes straight through. */
export function PlanNeededGate({ workspaceId, action, plansHref, paymentHref, children }: PlanNeededGateProps) {
  const { block } = useWriteBlock(workspaceId)
  const fallback = usePlanNeededHrefs()
  const copy = planNeededCopy(block, action)
  if (!copy) return <>{children}</>
  return (
    <PlanNeededCard
      copy={copy}
      plansHref={plansHref ?? fallback.plansHref}
      paymentHref={paymentHref ?? fallback.paymentHref}
    />
  )
}
