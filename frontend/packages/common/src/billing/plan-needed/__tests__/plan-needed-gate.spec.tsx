import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'

const subscription = vi.fn()
vi.mock('../../../queries/billing', () => ({ useSubscription: () => subscription() }))
vi.mock('../../../hooks/use-conversation-thread/conversation-links', () => ({
  useQuotaFailureHrefs: () => ({ upgrade_plan: '/w/plans', top_up: '/w/billing' }),
}))

const { PlanNeededGate } = await import('../plan-needed-gate')

const hrefs = { plansHref: '/w/plans', paymentHref: '/w/payment' }

describe('PlanNeededGate', () => {
  beforeEach(() => subscription.mockReset())

  it('should open the wizard when nothing blocks the workspace', () => {
    subscription.mockReturnValue({ data: { write_block: '' }, isLoading: false })
    render(
      <PlanNeededGate workspaceId="w" {...hrefs}>
        Wizard
      </PlanNeededGate>,
    )

    expect(screen.getByText('Wizard')).toBeInTheDocument()
  })

  it('should put the card in place of the form when the trial has ended', () => {
    subscription.mockReturnValue({ data: { write_block: 'trial_ended' }, isLoading: false })
    render(
      <PlanNeededGate workspaceId="w" {...hrefs}>
        Wizard
      </PlanNeededGate>,
    )

    expect(screen.queryByText('Wizard')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Choose a plan' })).toBeInTheDocument()
  })

  it('should put a compact card in place of a form inside a page', () => {
    subscription.mockReturnValue({ data: { write_block: 'past_due' }, isLoading: false })
    render(
      <PlanNeededGate workspaceId="w" action="add people to this project">
        Add form
      </PlanNeededGate>,
    )

    expect(screen.queryByText('Add form')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent("Your last payment didn't go through")
    expect(screen.getByRole('link', { name: 'Update payment details' })).toHaveAttribute('href', '/w/billing')
  })
})
