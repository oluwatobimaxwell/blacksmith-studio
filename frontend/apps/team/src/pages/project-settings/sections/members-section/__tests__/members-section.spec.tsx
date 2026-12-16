import { beforeEach, describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { PROJECT_ID, WORKSPACE_ID, buildProject } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import MembersSection from '../members-section'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function renderSection() {
  return renderRoute(
    [
      {
        path: '/:workspaceId/projects/:projectId/settings/members',
        element: <MembersSection />,
      },
    ],
    {
      initialEntries: [`/${WORKSPACE_ID}/projects/${PROJECT_ID}/settings/members`],
    },
  )
}

function projectWithMembership(isOwner: boolean) {
  return {
    ...buildProject({ setup_status: 'complete' }),
    can_manage: isOwner,
    can_manage_members: isOwner,
    my_membership: {
      id: 'membership-owner-1',
      archetype: 'startup-senior',
      specialization: 'fullstack',
      onboarding_completed_at: '2026-05-13T00:00:00Z',
      is_owner: isOwner,
    },
  } as unknown as ReturnType<typeof buildProject>
}

describe('MembersSection', () => {
  beforeEach(() => {
    patchMockState({ project: projectWithMembership(true) })
  })

  it('should render the roster with owner and onboarding badges', async () => {
    renderSection()
    expect(await screen.findByText('tobi')).toBeInTheDocument()
    expect(screen.getByText('ada')).toBeInTheDocument()
    expect(screen.getByText(/owner/i)).toBeInTheDocument()
    expect(screen.getByText(/onboarding/i)).toBeInTheDocument()
  })

  it('should show each member email alongside their discipline', async () => {
    renderSection()
    expect(await screen.findByText('ada@team.dev')).toBeInTheDocument()
    expect(screen.getByText('tobi@team.dev')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Discipline of ada: Backend' })).toBeInTheDocument()
  })

  it('should let whoever manages the project give a member another discipline', async () => {
    const changed: unknown[] = []
    server.use(
      http.patch(`${API}/api/projects/:id/members/:membershipId/`, async ({ request, params }) => {
        changed.push({ membership: params.membershipId, ...((await request.json()) as object) })
        return HttpResponse.json({})
      }),
    )
    const { user } = renderSection()

    const trigger = await screen.findByRole('button', { name: 'Discipline of ada: Backend' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(trigger)
    await user.click(await screen.findByRole('menuitem', { name: 'Sales' }))

    await waitFor(() => expect(changed).toEqual([{ membership: 'membership-member-2', discipline: 'sales' }]))
  })

  it('should show a plain member the disciplines without a way to change them', async () => {
    patchMockState({ project: projectWithMembership(false) })
    renderSection()

    expect(await screen.findByText('Backend')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^discipline of/i })).not.toBeInTheDocument()
  })

  it('should show the assign picker with candidates for the owner', async () => {
    renderSection()
    expect(await screen.findByLabelText(/assign a member/i)).toBeInTheDocument()
    expect(await screen.findByText(/casey/i, { selector: 'option' })).toBeInTheDocument()
  })

  it('should switch to inviting somebody new by email', async () => {
    renderSection()
    ;(await screen.findByText('By email')).click()
    expect(await screen.findByLabelText(/invite by email/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/assign a member/i)).toBeNull()
    expect(screen.getByText(/land on this project when they accept/i)).toBeInTheDocument()
  })

  it('should hide management controls from a non-owner member', async () => {
    patchMockState({ project: projectWithMembership(false) })
    renderSection()
    expect(await screen.findByText('tobi')).toBeInTheDocument()
    expect(screen.queryByLabelText(/assign a member/i)).toBeNull()
    expect(screen.queryByLabelText(/remove ada/i)).toBeNull()
  })
})
