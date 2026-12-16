/**
 * Once a workspace's trial has ended, nobody new can join it, but anyone
 * already in it can still be put on a project.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'

const subscription = vi.fn()
vi.mock('../../queries/billing', () => ({ useSubscription: () => subscription() }))
vi.mock('../../hooks/use-conversation-thread/conversation-links', () => ({
  useQuotaFailureHrefs: () => ({ upgrade_plan: '/w/plans', top_up: '/w/billing' }),
}))

const { AddMemberControl } = await import('../add-member-control')

function renderControl() {
  render(
    <AddMemberControl
      workspaceId="w"
      candidates={[{ value: '7', label: 'Casey' }]}
      selectedUserId=""
      onSelectUser={() => {}}
      onAssign={() => {}}
      isAssigning={false}
      inviteEmail=""
      onInviteEmailChange={() => {}}
      onInvite={() => {}}
      isInviting={false}
    />,
  )
}

describe('AddMemberControl after the trial has ended', () => {
  it('should still offer the people already in the workspace', () => {
    subscription.mockReturnValue({ data: { write_block: 'trial_ended' }, isLoading: false })
    renderControl()

    expect(screen.getByLabelText(/assign a member/i)).toBeInTheDocument()
  })

  it('should stop inviting somebody new by email', async () => {
    subscription.mockReturnValue({ data: { write_block: 'trial_ended' }, isLoading: false })
    renderControl()

    await userEvent.click(screen.getByText('By email'))

    expect(await screen.findByRole('link', { name: 'Choose a plan' })).toBeInTheDocument()
    expect(screen.queryByLabelText(/invite by email/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/when they accept the invite/i)).not.toBeInTheDocument()
  })
})
