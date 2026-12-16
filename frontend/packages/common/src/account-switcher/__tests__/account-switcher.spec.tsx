import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@blacksmith/test-utils'
import { AccountSwitcher, type AccountSwitcherProps } from '..'

const WORKSPACES = [
  { id: 'w1', name: 'Personal', subtitle: 'Personal' },
  { id: 'w2', name: 'Forge Academy', subtitle: 'School' },
]

function setup(over: Partial<AccountSwitcherProps> = {}) {
  const props: AccountSwitcherProps = {
    email: 'ada@forge.dev',
    workspace: { id: 'w1', name: 'Personal', subtitle: 'Personal' },
    workspaces: WORKSPACES,
    onSelectWorkspace: vi.fn(),
    onCreateWorkspace: vi.fn(),
    links: [{ key: 'account', links: [{ key: 'settings', label: 'Settings', icon: null, onClick: vi.fn() }] }],
    onColorModeChange: vi.fn(),
    onLogout: vi.fn(),
    isCollapsed: false,
    ...over,
  }
  const view = render(<AccountSwitcher {...props} />)
  return { ...view, props }
}

describe('AccountSwitcher', () => {
  it('should name the workspace you are in, and what you are there, on the trigger', () => {
    setup({ workspace: { id: 'w2', name: 'Forge Academy', subtitle: 'Owner' } })

    const trigger = screen.getByRole('button', { name: /Account and workspace — Forge Academy/ })
    expect(within(trigger).getByText('Owner')).toBeInTheDocument()
  })

  it('should show who you are signed in as, the theme toggle, and signing out', async () => {
    const { user, props } = setup({ name: 'Ada Lovelace' })

    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))
    expect(await screen.findByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('ada@forge.dev')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /Switch to (light|dark) mode/ }))
    expect(props.onColorModeChange).toHaveBeenCalledWith(expect.stringMatching(/^(light|dark)$/))

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(props.onLogout).toHaveBeenCalled()
  })

  it('should list every workspace from the workspace row, tick the current one, and switch', async () => {
    const { user, props } = setup()

    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))
    await user.click(await screen.findByRole('button', { expanded: false, name: /Personal/ }))
    const list = await screen.findByRole('group', { name: 'Workspaces' })
    expect(within(list).getByLabelText('Current workspace')).toBeInTheDocument()

    await user.click(within(list).getByRole('button', { name: /Forge Academy/ }))
    expect(props.onSelectWorkspace).toHaveBeenCalledWith('w2')
  })

  it('should offer making another workspace at the foot of the list', async () => {
    const { user, props } = setup()

    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))
    await user.click(await screen.findByRole('button', { expanded: false, name: /Personal/ }))
    await user.click(await screen.findByRole('button', { name: 'Create workspace' }))

    expect(props.onCreateWorkspace).toHaveBeenCalled()
  })

  it("should run a link's action", async () => {
    const { user, props } = setup()

    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))
    await user.click(await screen.findByRole('button', { name: 'Settings' }))

    expect(props.links[0]!.links[0]!.onClick).toHaveBeenCalled()
  })

  it('should name a group once, above its rows', async () => {
    const { user } = setup({
      links: [
        {
          key: 'workspace',
          title: 'Workspace',
          links: [{ key: 'admin', label: 'Admin', icon: null, onClick: vi.fn() }],
        },
      ],
    })

    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))

    expect(await screen.findByText('Workspace')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Admin' })).toBeInTheDocument()
  })

  it('should show a workspace badge on the trigger and in the list', async () => {
    const { user } = setup({ renderWorkspaceBadge: (id) => <span>{`dot-${id}`}</span> })

    expect(screen.getByText('dot-w1')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Account and workspace/ }))
    await user.click(await screen.findByRole('button', { expanded: false, name: /Personal/ }))
    expect(screen.getByText('dot-w2')).toBeInTheDocument()
  })
})
