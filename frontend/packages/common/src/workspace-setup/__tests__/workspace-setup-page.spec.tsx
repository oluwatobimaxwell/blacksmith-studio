import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'

const mutate = vi.fn()
vi.mock('../../queries/organizations', () => ({
  useCreateWorkspace: () => ({ mutate, isPending: false }),
}))
vi.mock('../../hooks', () => ({ useMe: () => ({ data: { used_trial_kinds: [] } }) }))
vi.mock('../../queries/billing', () => ({
  usePricing: () => ({ data: { plans: [{ workspace_kind: 'team', trial_days: 0, price_usd_cents: 10_200 }] } }),
}))

const ask = vi.fn()
vi.mock('../hooks/use-setup-sign-out', () => ({
  useSetupSignOut: () => ({
    email: 'ada@example.com',
    ask,
    dialog: { isOpen: false, onClose: vi.fn(), onConfirm: vi.fn(), isLoading: false },
  }),
}))

const { WorkspaceSetupPage } = await import('../workspace-setup-page')
const { TEAM_KIND, WorkspaceAppProvider } = await import('../../workspace-app')

const onCreated = vi.fn()

function openSetup() {
  render(
    <WorkspaceAppProvider app={{ kinds: ['team'], setupKinds: [TEAM_KIND], otherAppUrl: '' }}>
      <WorkspaceSetupPage onCreated={onCreated} />
    </WorkspaceAppProvider>,
  )
}

describe('WorkspaceSetupPage', () => {
  beforeEach(() => {
    mutate.mockReset()
    onCreated.mockReset()
  })

  it('should ask for the name straight away where there is one kind of workspace', () => {
    openSetup()

    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.queryByText(/What is it for/)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toBeInTheDocument()
  })

  it('should not create a workspace with no name', async () => {
    openSetup()

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByText('Give the workspace a name.')).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('should create it with its details and open it on its plans', async () => {
    mutate.mockImplementation((_vars: unknown, options?: { onSuccess?: (workspace: { id: string }) => void }) =>
      options?.onSuccess?.({ id: 'w-new' }),
    )
    openSetup()

    await userEvent.type(screen.getByLabelText(/^Name/), 'Forge Labs')
    await userEvent.type(screen.getByLabelText(/Billing email/), 'billing@forge.example')
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith({ id: 'w-new', kind: 'team', needsPlan: true }))
    expect(mutate.mock.calls[0]?.[0]).toEqual({
      body: { kind: 'team', name: 'Forge Labs', billing_email: 'billing@forge.example' },
    })
  })

  it('should say who is signed in and ask before signing them out', async () => {
    openSetup()

    expect(screen.getByText('Signed in as ada@example.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(ask).toHaveBeenCalled()
  })
})
