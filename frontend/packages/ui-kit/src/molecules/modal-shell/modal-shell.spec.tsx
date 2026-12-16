import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ModalShell } from './modal-shell'

describe('ModalShell', () => {
  it('should not render its children when isOpen is false', () => {
    render(
      <ModalShell isOpen={false} onClose={vi.fn()}>
        <div>Body</div>
      </ModalShell>,
    )
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('should render its children when open', () => {
    render(
      <ModalShell isOpen onClose={vi.fn()}>
        <div>Body</div>
      </ModalShell>,
    )
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('should render a close button by default', () => {
    render(
      <ModalShell isOpen onClose={vi.fn()}>
        <div>Body</div>
      </ModalShell>,
    )
    expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument()
  })

  it('should hide the close button when hideCloseButton is set', () => {
    render(
      <ModalShell isOpen onClose={vi.fn()} hideCloseButton>
        <div>Body</div>
      </ModalShell>,
    )
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument()
  })

  it('should fire onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(
      <ModalShell isOpen onClose={onClose}>
        <div>Body</div>
      </ModalShell>,
    )
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })

  it('should offer filling the screen only when asked, saying which way it goes', async () => {
    // Hidden below `md` by a media query, which jsdom does not apply, so found by its label rather than its role.
    const onToggle = vi.fn()
    const { rerender, user } = render(
      <ModalShell isOpen onClose={() => {}}>
        <p>Body</p>
      </ModalShell>,
    )
    expect(screen.queryByLabelText('Full screen')).not.toBeInTheDocument()

    rerender(
      <ModalShell isOpen onClose={() => {}} onToggleFullScreen={onToggle}>
        <p>Body</p>
      </ModalShell>,
    )
    await user.click(screen.getByLabelText('Full screen'))
    expect(onToggle).toHaveBeenCalled()

    rerender(
      <ModalShell isOpen onClose={() => {}} onToggleFullScreen={onToggle} isFullScreen>
        <p>Body</p>
      </ModalShell>,
    )
    expect(screen.getByLabelText('Exit full screen')).toBeInTheDocument()
  })
})
