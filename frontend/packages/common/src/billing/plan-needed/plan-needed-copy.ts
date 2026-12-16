import type { BlankEnum, WriteBlockEnum } from '@blacksmith/api'
import { CreditCard, Hourglass, Sparkles, type LucideIcon } from 'lucide-react'

export type WriteBlock = WriteBlockEnum | BlankEnum

export interface PlanNeededCopy {
  icon: LucideIcon
  /** The kit colour the backdrop glows with. */
  glow: string
  title: string
  body: string
  /** What choosing a plan gives back, as short lines. */
  points: string[]
  cta: string
  /** Which of the host's billing pages the button opens; null for no
   *  button, when the reader can't change the plan. */
  to: 'plans' | 'payment' | null
}

/** What the person was about to do, said after "to": "start a new project". */
export const DEFAULT_PLAN_NEEDED_ACTION = 'start a new project'

const COPY: Record<WriteBlockEnum, (action: string) => PlanNeededCopy> = {
  plan_needed: (action) => ({
    icon: Sparkles,
    glow: 'accent',
    title: 'Choose a plan to get started',
    body: `This workspace doesn't have a plan yet. Choose one to ${action} and bring your AI team in.`,
    points: ['Invite your people', 'Start projects', 'Put your AI team to work'],
    cta: 'Choose a plan',
    to: 'plans',
  }),
  trial_ended: (action) => ({
    icon: Hourglass,
    glow: 'warning',
    title: 'Your free trial has ended',
    body: `Your projects and your work are safe, and you can still open everything. Choose a plan to ${action} and get your AI team working again.`,
    points: ['Start new projects', 'Your AI team checks your code again', 'Keep every level and note you have earned'],
    cta: 'Choose a plan',
    to: 'plans',
  }),
  past_due: (action) => ({
    icon: CreditCard,
    glow: 'danger',
    title: "Your last payment didn't go through",
    body: `Your work is safe. Update your payment details to ${action}. Everything carries on as soon as the payment goes through.`,
    points: [],
    cta: 'Update payment details',
    to: 'payment',
  }),
}

/** Which of the host's billing pages the copy's button opens. */
export function planNeededHref(copy: PlanNeededCopy, hrefs: { plansHref: string; paymentHref: string }): string {
  if (copy.to === null) return ''
  return copy.to === 'plans' ? hrefs.plansHref : hrefs.paymentHref
}

/** What to say when nothing new can be made, or nothing when it can.
 *  `action` is what they were about to do, so any screen can reuse it. */
export function planNeededCopy(
  block: WriteBlock | undefined,
  action: string = DEFAULT_PLAN_NEEDED_ACTION,
): PlanNeededCopy | undefined {
  return block ? COPY[block](action) : undefined
}
