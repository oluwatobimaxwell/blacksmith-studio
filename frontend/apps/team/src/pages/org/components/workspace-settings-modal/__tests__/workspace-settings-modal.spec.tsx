import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { OrgProvider } from '../../org-context'
import { WorkspaceSettingsModal } from '../workspace-settings-modal'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'
const ALLOWED = { state: true, reason: '' }

function signInAs(...granted: string[]) {
  server.use(
    http.get(`${API}/api/organizations/:orgId/capabilities/`, () =>
      HttpResponse.json({ capabilities: Object.fromEntries(granted.map((slug) => [slug, ALLOWED])) }),
    ),
  )
}

function render() {
  return renderRoute(
    [
      {
        path: '/:workspaceId/settings',
        element: (
          <OrgProvider value={{ workspaceId: WORKSPACE, organization: { id: WORKSPACE, name: 'Lagos Code' } }}>
            <WorkspaceSettingsModal />
          </OrgProvider>
        ),
        children: [{ path: 'general', element: <div>General body</div> }],
      },
    ],
    { initialEntries: [`/${WORKSPACE}/settings/general`] },
  )
}

describe('the workspace settings modal', () => {
  it("should open over the page with the workspace's sections under their headings, and no danger zone", async () => {
    signInAs('can_manage_org_settings', 'can_manage_managers', 'can_manage_org_danger', 'can_manage_machines')
    render()

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Workspace settings')).toBeInTheDocument()
    expect(within(dialog).getByText('Lagos Code')).toBeInTheDocument()
    expect(await within(dialog).findByRole('link', { name: 'General' })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/settings/general`,
    )
    expect(within(dialog).queryByRole('link', { name: 'Infrastructure' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: 'Managers' })).not.toBeInTheDocument()
    // The workspace and its people, then what its agents work with; archiving is at the foot of General.
    expect(within(dialog).getByText('Workspace', { selector: 'p, span, div' })).toBeInTheDocument()
    expect(within(dialog).getByText('Agents')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Agent computers' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: 'Danger zone' })).not.toBeInTheDocument()
    expect(within(dialog).getByText('General body')).toBeInTheDocument()
  })

  it('should list the billing pages under their own heading for someone who looks after billing', async () => {
    signInAs('can_manage_billing')
    render()

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('link', { name: 'Budgets' })).toHaveAttribute(
      'href',
      `/${WORKSPACE}/settings/budgets`,
    )
    expect(within(dialog).getByText('Billing')).toBeInTheDocument()
  })

  it('should list only what someone may open', async () => {
    signInAs()
    render()

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('link', { name: 'Permissions' })).toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: 'General' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: 'Budgets' })).not.toBeInTheDocument()
  })
})
