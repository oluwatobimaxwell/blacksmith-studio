import { describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderRoute, screen, waitFor, within } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { server } from '@/__tests__/mocks/server'
import DangerSection from '../danger-section'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const logout = vi.fn((_: unknown, done?: { onSettled?: () => void }) => done?.onSettled?.())
vi.mock('@blacksmith/auth', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useAuth: () => ({ logout: { mutate: logout, isPending: false } }),
  AuthPath: { Login: '/login' },
}))

const REASONS = [
  { value: 'not_using', label: "I don't use it enough" },
  { value: 'found_another', label: 'I found something that suits me better' },
  { value: 'other', label: 'Something else' },
]

function serve() {
  const sent: unknown[] = []
  server.use(
    http.get(`${API}/api/auth/account-deletion/`, () =>
      HttpResponse.json({ reasons: REASONS, scheduled_for: null, grace_days: 14 }),
    ),
    http.post(`${API}/api/auth/account-deletion/`, async ({ request }) => {
      sent.push(await request.json())
      return HttpResponse.json(
        { reasons: REASONS, scheduled_for: '2026-11-04T09:00:00Z', grace_days: 14 },
        { status: 201 },
      )
    }),
  )
  return sent
}

function renderDanger() {
  return renderRoute(
    [
      { path: '/settings/danger', element: <DangerSection /> },
      { path: '/login', element: <p>Sign in</p> },
    ],
    { initialEntries: ['/settings/danger'] },
  )
}

async function openDialog() {
  await userEvent.click(await screen.findByRole('button', { name: 'Delete my account' }))
  return screen.findByRole('dialog', { name: /sorry to see you go/ })
}

describe('deleting your account', () => {
  it('should ask why they are leaving before anything else', async () => {
    serve()
    renderDanger()

    const dialog = await openDialog()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }))

    expect(await within(dialog).findByText('Pick the reason closest to yours.')).toBeInTheDocument()
  })

  it('should ask for their own words when the reason is something else', async () => {
    serve()
    renderDanger()

    const dialog = await openDialog()
    await userEvent.click(await within(dialog).findByRole('radio', { name: 'Something else' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }))

    expect(await within(dialog).findByText('Tell us a little about why you are leaving.')).toBeInTheDocument()
    expect(within(dialog).getByRole('textbox', { name: /Tell us why/ })).toBeInTheDocument()
  })

  it('should delete only once they type their email, then sign them out', async () => {
    const sent = serve()
    renderDanger()

    const dialog = await openDialog()
    await userEvent.click(await within(dialog).findByRole('radio', { name: 'I found something that suits me better' }))
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Anything else/ }), 'Went with another tool.')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }))

    const confirm = await screen.findByRole('dialog', { name: /Delete your account\?/ })
    expect(within(confirm).getByText(/For 14 days your account waits/)).toBeInTheDocument()
    const remove = within(confirm).getByRole('button', { name: 'Delete my account' })
    expect(remove).toBeDisabled()
    await userEvent.type(within(confirm).getByLabelText('Type your email to confirm'), 'me@team.dev')
    await userEvent.click(remove)

    expect(await screen.findByText('Sign in')).toBeInTheDocument()
    expect(sent).toEqual([
      { reason: 'found_another', details: 'Went with another tool.', confirm_email: 'me@team.dev' },
    ])
    expect(logout).toHaveBeenCalled()
  })

  it('should keep the account when they back out', async () => {
    const sent = serve()
    renderDanger()

    const dialog = await openDialog()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep my account' }))

    await waitFor(() => expect(screen.queryByRole('dialog', { name: /sorry to see you go/ })).not.toBeInTheDocument())
    expect(sent).toEqual([])
  })

  it('should say so when the reasons cannot be loaded, and try again', async () => {
    let attempts = 0
    server.use(
      http.get(`${API}/api/auth/account-deletion/`, () => {
        attempts += 1
        return attempts === 1
          ? HttpResponse.json({ detail: 'Down' }, { status: 400 })
          : HttpResponse.json({ reasons: REASONS, scheduled_for: null, grace_days: 14 })
      }),
    )
    renderDanger()

    const dialog = await openDialog()
    expect(await within(dialog).findByText("We couldn't load the reasons")).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Try again' }))

    expect(await within(dialog).findByRole('radio', { name: 'Something else' })).toBeInTheDocument()
  })
})
