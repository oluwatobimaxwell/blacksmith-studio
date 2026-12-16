/**
 * A workspace's admins manage the disciplines people pick when they join a project, in a drawer on Members: they add their own, hide built-in ones
 * nobody uses, and delete their own, whose holders are given Other.
 */
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import type { DisciplineSettings } from '@blacksmith/api'
import { renderRoute, screen, waitFor, within } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { DisciplinesDrawer } from '..'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WORKSPACE = 'ws-1'
const ROLES_URL = `${API}/api/organizations/:orgId/disciplines/`

const discipline = (overrides: Partial<DisciplineSettings>): DisciplineSettings => ({
  key: 'r',
  label: 'Discipline',
  description: '',
  focus: '',
  writes_code: false,
  is_custom: false,
  is_hidden: false,
  is_fallback: false,
  holders: 0,
  ...overrides,
})

const ROLES = [
  discipline({ key: 'backend', label: 'Backend', focus: 'backend', writes_code: true, holders: 2 }),
  discipline({ key: 'sales', label: 'Sales' }),
  discipline({ key: 'other', label: 'Other', is_fallback: true }),
  discipline({ key: 'c-legal', label: 'Legal', description: 'Contracts and compliance.', is_custom: true, holders: 3 }),
]

function mockRoles(disciplines: DisciplineSettings[] = ROLES) {
  const sent: { method: string; key?: string; body?: unknown }[] = []
  server.use(
    http.get(ROLES_URL, () => HttpResponse.json(disciplines)),
    http.post(ROLES_URL, async ({ request }) => {
      const body = (await request.json()) as Record<string, string>
      sent.push({ method: 'POST', body })
      return HttpResponse.json(discipline({ key: 'c-new', is_custom: true, ...body }), { status: 201 })
    }),
    http.patch(`${ROLES_URL}:key/`, async ({ request, params }) => {
      const body = await request.json()
      sent.push({ method: 'PATCH', key: String(params.key), body })
      return HttpResponse.json(disciplines.find((each) => each.key === params.key))
    }),
    http.delete(`${ROLES_URL}:key/`, ({ params }) => {
      sent.push({ method: 'DELETE', key: String(params.key) })
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return sent
}

function render() {
  return renderRoute(
    [
      {
        path: '/:workspaceId/settings/members',
        element: <DisciplinesDrawer workspaceId={WORKSPACE} isOpen onClose={() => {}} />,
      },
    ],
    { initialEntries: [`/${WORKSPACE}/settings/members`] },
  )
}

describe('DisciplinesDrawer', () => {
  it("should list the workspace's own disciplines and the built-in ones with who holds them", async () => {
    mockRoles()
    render()

    expect(await screen.findByText('Legal')).toBeInTheDocument()
    expect(screen.getByText('Contracts and compliance.')).toBeInTheDocument()
    expect(screen.getByText('3 people')).toBeInTheDocument()
    expect(screen.getByText('Works on the code')).toBeInTheDocument()
    expect(screen.getByText('Always offered')).toBeInTheDocument()
  })

  it('should add a discipline that works on the code', async () => {
    const sent = mockRoles()
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: 'Add discipline' }))
    // The form opens over the drawer, which then hides from the reader, so its fields and button are the only ones.
    await user.type(await screen.findByLabelText('Name'), 'Platform')
    await user.selectOptions(screen.getByLabelText('Work on the code'), 'infrastructure')
    await user.click(screen.getByRole('button', { name: 'Add discipline' }))

    await waitFor(() =>
      expect(sent).toContainEqual({
        method: 'POST',
        body: { label: 'Platform', description: '', focus: 'infrastructure' },
      }),
    )
  })

  it('should stop offering a built-in discipline nobody does', async () => {
    const sent = mockRoles()
    const { user } = render()

    await user.click(await screen.findByRole('checkbox', { name: 'Offer Sales' }))

    await waitFor(() => expect(sent).toContainEqual({ method: 'PATCH', key: 'sales', body: { is_hidden: true } }))
  })

  it('should say who a deleted discipline moves before deleting it', async () => {
    const sent = mockRoles()
    const { user } = render()

    await user.click(await screen.findByRole('button', { name: 'More for Legal' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const confirm = await screen.findByRole('dialog', { name: 'Delete Legal?' })
    expect(within(confirm).getByText(/Whoever holds it \(3 people\) gets the Other discipline/)).toBeInTheDocument()
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(sent).toContainEqual({ method: 'DELETE', key: 'c-legal' }))
  })
})
