import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { PlanNeededCard } from '../plan-needed-card'
import { planNeededCopy } from '../plan-needed-copy'

describe('PlanNeededCard', () => {
  it('should stand alone with just its main button', () => {
    render(
      <PlanNeededCard
        copy={planNeededCopy('trial_ended', 'invite a teammate')!}
        plansHref="/plans"
        paymentHref="/pay"
      />,
    )

    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByText(/Choose a plan to invite a teammate/)).toBeInTheDocument()
  })

  it('should ask a workspace with no plan yet to choose one, not say a trial ended', () => {
    render(
      <PlanNeededCard
        copy={planNeededCopy('plan_needed', 'invite a teammate')!}
        plansHref="/plans"
        paymentHref="/pay"
      />,
    )

    expect(screen.getByText('Choose a plan to get started')).toBeInTheDocument()
    expect(screen.queryByText(/trial/)).not.toBeInTheDocument()
  })

  it('should name what was being started when given a label', () => {
    render(
      <PlanNeededCard
        copy={planNeededCopy('trial_ended')!}
        plansHref="/plans"
        paymentHref="/pay"
        eyebrow="New project"
      />,
    )

    expect(screen.getByText('New project')).toBeInTheDocument()
  })

  it('should leave out a button whose page the host cannot build yet', () => {
    render(<PlanNeededCard copy={planNeededCopy('trial_ended')!} plansHref="" paymentHref="" />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
