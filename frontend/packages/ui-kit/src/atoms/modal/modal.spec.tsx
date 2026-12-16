import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay } from './modal'

function Harness({ isOpen = true, onClose = () => {} }: { isOpen?: boolean; onClose?: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Sprint settings</ModalHeader>
        <ModalCloseButton />
        <ModalBody>Body content</ModalBody>
        <ModalFooter>Footer content</ModalFooter>
      </ModalContent>
    </Modal>
  )
}

describe('Modal', () => {
  it('should not render content when isOpen is false', () => {
    render(<Harness isOpen={false} />)
    expect(screen.queryByText('Sprint settings')).not.toBeInTheDocument()
  })

  it('should render header, body, and footer when open', () => {
    render(<Harness isOpen />)
    expect(screen.getByText('Sprint settings')).toBeInTheDocument()
    expect(screen.getByText('Body content')).toBeInTheDocument()
    expect(screen.getByText('Footer content')).toBeInTheDocument()
  })

  it('should expose dialog role', () => {
    render(<Harness isOpen />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('should fire onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(<Harness isOpen onClose={onClose} />)
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })

  it('should match snapshot when open', () => {
    const { baseElement } = render(<Harness isOpen />)
    expect(baseElement).toMatchSnapshot()
  })
})
