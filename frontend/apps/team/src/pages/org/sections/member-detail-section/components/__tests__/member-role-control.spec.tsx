import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Enrollment } from '@blacksmith/api'
import { useChangeMemberRole } from '@/api/hooks/organizations'
import { useCurrentWorkspace } from '@/shared/hooks'
import { MemberRoleControl } from '../member-role-control'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentWorkspace: vi.fn() }))
vi.mock('@/api/hooks/organizations', async (actual) => ({ ...(await actual<object>()), useChangeMemberRole: vi.fn() }))

const mutate = vi.fn()

function show(role: Enrollment['role'], { as }: { as: string }) {
  vi.mocked(useCurrentWorkspace).mockReturnValue({ workspace: { id: 'w1', role: as } } as never)
  vi.mocked(useChangeMemberRole).mockReturnValue({ mutate, isPending: false } as never)
  render(<MemberRoleControl orgId="w1" member={{ id: 'm1', role } as Enrollment} />)
}

describe('MemberRoleControl', () => {
  it("should let the owner change a member's role", async () => {
    show('member', { as: 'owner' })

    await userEvent.selectOptions(screen.getByLabelText('Role'), 'admin')

    expect(mutate).toHaveBeenCalledWith(
      { path: { org_id: 'w1', member_id: 'm1' }, body: { role: 'admin' } },
      expect.anything(),
    )
  })

  it("should only say the owner's role, which never changes", () => {
    show('owner', { as: 'owner' })
    expect(screen.getByText('Owner')).toBeInTheDocument()
    expect(screen.queryByLabelText('Role')).not.toBeInTheDocument()
  })

  it('should only say the role to someone who cannot change it', () => {
    show('billing', { as: 'billing' })

    expect(screen.getByText('Billing')).toBeInTheDocument()
    expect(screen.queryByLabelText('Role')).not.toBeInTheDocument()
  })
})
