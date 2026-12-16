import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Menu, MenuButton, MenuItem, MenuList } from './menu'

function Harness({ onSignOut }: { onSignOut?: () => void }) {
  return (
    <Menu>
      <MenuButton>User</MenuButton>
      <MenuList>
        <MenuItem>Profile</MenuItem>
        <MenuItem>Settings</MenuItem>
        <MenuItem onClick={onSignOut}>Sign out</MenuItem>
      </MenuList>
    </Menu>
  )
}

describe('Menu', () => {
  it('should render the menu trigger button', () => {
    render(<Harness />)
    expect(screen.getByRole('button', { name: 'User' })).toBeInTheDocument()
  })

  it('should keep the menu list out of the page until it opens', () => {
    render(<Harness />)
    expect(screen.queryByText('Profile')).not.toBeInTheDocument()
  })

  it('should reveal menu items when the trigger is clicked', async () => {
    const { user } = render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'User' }))
    expect(await screen.findByText('Profile')).toBeVisible()
    expect(screen.getByText('Settings')).toBeVisible()
  })

  it('should fire item onClick when clicked', async () => {
    const onSignOut = vi.fn()
    const { user } = render(<Harness onSignOut={onSignOut} />)
    await user.click(screen.getByRole('button', { name: 'User' }))
    await user.click(await screen.findByText('Sign out'))
    expect(onSignOut).toHaveBeenCalledOnce()
  })

  it('should match snapshot', () => {
    const { container } = render(<Harness />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
