import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'

const subscription = vi.fn()
vi.mock('../../../queries/billing', () => ({ useSubscription: () => subscription() }))
vi.mock('../../../hooks/use-conversation-thread/conversation-links', () => ({
  useQuotaFailureHrefs: () => ({ upgrade_plan: '/w/plans', top_up: '/w/billing' }),
}))

const { usePlanNeededGuard } = await import('../use-plan-needed-guard')

function InviteButton({ onOpen }: { onOpen: () => void }) {
  const plan = usePlanNeededGuard('w', 'invite people')
  return (
    <>
      <button type="button" onClick={plan.guard(onOpen)}>
        Invite
      </button>
      {plan.dialog}
    </>
  )
}

describe('usePlanNeededGuard', () => {
  beforeEach(() => subscription.mockReset())

  it('should open the form when nothing blocks the workspace', () => {
    subscription.mockReturnValue({ data: { write_block: '' }, isLoading: false })
    const onOpen = vi.fn()
    render(<InviteButton onOpen={onOpen} />)

    fireEvent.click(screen.getByRole('button', { name: 'Invite' }))

    expect(onOpen).toHaveBeenCalled()
  })

  it('should say the trial ended instead of opening the form', async () => {
    subscription.mockReturnValue({ data: { write_block: 'trial_ended' }, isLoading: false })
    const onOpen = vi.fn()
    render(<InviteButton onOpen={onOpen} />)

    fireEvent.click(screen.getByRole('button', { name: 'Invite' }))

    expect(onOpen).not.toHaveBeenCalled()
    expect(await screen.findByText(/Choose a plan to invite people/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Choose a plan' })).toHaveAttribute('href', '/w/plans')
  })
})
