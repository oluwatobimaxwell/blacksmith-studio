import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ConfirmModal } from './confirm-modal'

describe('ConfirmModal', () => {
  it('should not render anything when isOpen is false', () => {
    render(<ConfirmModal isOpen={false} onClose={vi.fn()} onConfirm={vi.fn()} title="Delete?" />)
    expect(screen.queryByText('Delete?')).not.toBeInTheDocument()
  })

  it('should render title and description when open', () => {
    render(
      <ConfirmModal
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Delete sprint?"
        description="This cannot be undone."
      />,
    )
    expect(screen.getByText('Delete sprint?')).toBeInTheDocument()
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument()
  })

  it('should render Cancel and confirm buttons', () => {
    render(<ConfirmModal isOpen onClose={vi.fn()} onConfirm={vi.fn()} title="X" confirmLabel="Delete" />)
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('should fire onClose when Cancel is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(<ConfirmModal isOpen onClose={onClose} onConfirm={vi.fn()} title="X" />)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('should fire onConfirm when the confirm button is clicked', async () => {
    const onConfirm = vi.fn()
    const { user } = render(<ConfirmModal isOpen onClose={vi.fn()} onConfirm={onConfirm} title="X" />)
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onConfirm).toHaveBeenCalled()
  })

  it('should match snapshot when open', () => {
    const { baseElement } = render(
      <ConfirmModal isOpen onClose={vi.fn()} onConfirm={vi.fn()} title="Snap" description="Body" />,
    )
    expect(baseElement).toMatchSnapshot()
  })
})
