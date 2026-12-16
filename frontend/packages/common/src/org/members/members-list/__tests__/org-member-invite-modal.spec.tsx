import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { OrgMemberInviteModal } from '../org-member-invite-modal'

const mutate = vi.fn()
vi.mock('@blacksmith/api', async (actual) => ({
  ...(await actual<object>()),
  useApiMutation: () => ({ mutate, isPending: false }),
}))

const ROLES = [
  { value: 'member', label: 'Member' },
  { value: 'billing', label: 'Billing' },
] as const

describe('OrgMemberInviteModal', () => {
  it('should send the role picked with the invite', async () => {
    render(<OrgMemberInviteModal isOpen onClose={vi.fn()} orgId="w1" roles={ROLES} />)

    await userEvent.type(screen.getByLabelText(/Email/), 'ada@forge.dev')
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'billing')
    await userEvent.click(screen.getByRole('button', { name: 'Send invite' }))

    await waitFor(() =>
      expect(mutate.mock.calls[0]?.[0]).toEqual({
        path: { org_id: 'w1' },
        body: { email: 'ada@forge.dev', role: 'billing' },
      }),
    )
  })

  it('should ask no role where the workspace has none', () => {
    render(<OrgMemberInviteModal isOpen onClose={vi.fn()} orgId="w1" />)

    expect(screen.queryByLabelText('Role')).not.toBeInTheDocument()
  })
})
