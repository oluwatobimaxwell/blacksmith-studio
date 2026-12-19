import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../../components/org-context'
import PermissionsSection from '../permissions-section'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = '11111111-1111-1111-1111-111111111111'

function renderPermissions(
  capabilities: Record<string, { state: boolean; reason: string; label?: string; description?: string }>,
) {
  server.use(http.get(`${API}/api/organizations/:org/capabilities/`, () => HttpResponse.json({ capabilities })))
  return renderRoute(
    [
      {
        path: '/:workspaceId',
        element: (
          <OrgProvider value={{ workspaceId: WORKSPACE, organization: { id: WORKSPACE, name: 'Forge' } }}>
            <PermissionsSection />
          </OrgProvider>
        ),
      },
    ],
    { initialEntries: [`/${WORKSPACE}`] },
  )
}

describe('workspace permissions', () => {
  it('should show API display text for allowed role capabilities and hide denied and plan entries', async () => {
    renderPermissions({
      can_manage_members: {
        state: true,
        reason: '',
        label: 'Manage the roster',
        description: 'Invite people and manage the workspace roster.',
      },
      can_manage_billing: {
        state: false,
        reason: 'Ask your administrator.',
        label: 'Manage the subscription',
        description: 'View invoices.',
      },
      'plan.can_create': { state: true, reason: '' },
    })

    expect(await screen.findByText('Manage the roster')).toBeInTheDocument()
    expect(screen.getByText('Invite people and manage the workspace roster.')).toBeInTheDocument()
    expect(screen.queryByText('Manage the subscription')).not.toBeInTheDocument()
    expect(screen.getByText(/Ask an owner or admin/)).toBeInTheDocument()
  })

  it('should not show access guidance if only a plan capability is denied', async () => {
    renderPermissions({
      can_manage_members: { state: true, reason: '', label: 'Members', description: 'Manage membership.' },
      'plan.can_create': { state: false, reason: 'Unavailable on this plan.' },
    })

    expect(await screen.findByText('Members')).toBeInTheDocument()
    expect(screen.queryByText(/Ask an owner or admin/)).not.toBeInTheDocument()
  })

  it('should show the empty state when only plan capabilities are granted', async () => {
    renderPermissions({
      can_manage_members: { state: false, reason: 'Denied', label: 'Members', description: 'Manage membership.' },
      'plan.can_create': { state: true, reason: '' },
    })

    expect(await screen.findByText('No permissions yet')).toBeInTheDocument()
    expect(screen.queryByText('Members')).not.toBeInTheDocument()
    expect(screen.getByText(/Ask an owner or admin/)).toBeInTheDocument()
  })
})
