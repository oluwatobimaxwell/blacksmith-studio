import { describe, expect, it, vi } from 'vitest'
import { LogOut, User as UserIcon } from 'lucide-react'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { Button } from '../button'
import { Modal, ModalBody, ModalContent, ModalOverlay } from '../modal'
import { ActionMenu } from './action-menu'

describe('ActionMenu', () => {
  it('should render the trigger', () => {
    render(<ActionMenu trigger={<Button>Open</Button>} items={[{ label: 'Profile' }]} />)
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('should keep its items out of the page until it opens', () => {
    render(<ActionMenu trigger={<Button>Open</Button>} items={[{ label: 'Profile' }]} />)
    expect(screen.queryByText('Profile')).not.toBeInTheDocument()
  })

  it('should render groups, dividers, and items when opened', async () => {
    const { user } = render(
      <ActionMenu
        trigger={<Button>Open</Button>}
        items={[
          {
            groupTitle: 'Account',
            items: [{ icon: <UserIcon />, label: 'Profile' }],
          },
          { divider: true },
          { icon: <LogOut />, label: 'Sign out', isDanger: true },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    // The menu opens with a transition, hidden until it settles.
    await waitFor(() => expect(screen.getByText('Account')).toBeVisible())
    expect(screen.getByText('Profile')).toBeVisible()
    expect(screen.getByText('Sign out')).toBeVisible()
  })

  it('should fire onClick for the selected item', async () => {
    const onClick = vi.fn()
    const { user } = render(<ActionMenu trigger={<Button>Open</Button>} items={[{ label: 'Sign out', onClick }]} />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(await screen.findByText('Sign out'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('should not fire onClick when the item is disabled', async () => {
    const onClick = vi.fn()
    const { user } = render(
      <ActionMenu trigger={<Button>Open</Button>} items={[{ label: 'Disabled', onClick, isDisabled: true }]} />,
    )
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(await screen.findByText('Disabled'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('should stay reachable by assistive tech when it opens inside a modal it mounted with', async () => {
    const { user } = render(
      <Modal isOpen onClose={vi.fn()}>
        <ModalOverlay />
        <ModalContent>
          <ModalBody>
            <ActionMenu trigger={<Button>Open</Button>} items={[{ label: 'Profile' }]} />
          </ModalBody>
        </ModalContent>
      </Modal>,
    )

    await user.click(await screen.findByRole('button', { name: 'Open' }))

    expect(await screen.findByRole('menuitem', { name: 'Profile' })).toBeInTheDocument()
  })
})
