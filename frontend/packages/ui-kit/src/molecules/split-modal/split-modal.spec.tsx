import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SplitModal } from './split-modal'

describe('SplitModal', () => {
  it('should not render its content when isOpen is false', () => {
    render(
      <SplitModal isOpen={false} onClose={vi.fn()} sidebar={<nav>Rail</nav>}>
        <div>Panel</div>
      </SplitModal>,
    )
    expect(screen.queryByText('Panel')).not.toBeInTheDocument()
  })

  it('should render the sidebar and content when open', () => {
    render(
      <SplitModal isOpen onClose={vi.fn()} sidebar={<nav>Rail</nav>}>
        <div>Panel</div>
      </SplitModal>,
    )
    expect(screen.getByText('Rail')).toBeInTheDocument()
    expect(screen.getByText('Panel')).toBeInTheDocument()
  })

  it('should render a close button by default', () => {
    render(
      <SplitModal isOpen onClose={vi.fn()} sidebar={<nav>Rail</nav>}>
        <div>Panel</div>
      </SplitModal>,
    )
    expect(screen.getByRole('button', { name: /close/i })).toBeInTheDocument()
  })

  it('should hide the close button when hideCloseButton is set', () => {
    render(
      <SplitModal isOpen onClose={vi.fn()} sidebar={<nav>Rail</nav>} hideCloseButton>
        <div>Panel</div>
      </SplitModal>,
    )
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument()
  })

  it('should fire onClose when the close button is clicked', async () => {
    const onClose = vi.fn()
    const { user } = render(
      <SplitModal isOpen onClose={onClose} sidebar={<nav>Rail</nav>}>
        <div>Panel</div>
      </SplitModal>,
    )
    await user.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })
})
