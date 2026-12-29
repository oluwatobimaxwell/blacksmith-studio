import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { AttachmentRow } from './attachment-row'
import { AttachmentViewerModal } from './viewer-modal'

const PICTURE = { id: '1', name: '#swap.png', contentType: 'image/png', url: 'blob:https://app.test/1' }
const PDF = { id: '2', name: 'Plan.pdf', contentType: 'application/pdf', url: 'https://files.test/plan.pdf' }

describe('AttachmentViewerModal', () => {
  it('should show a picture on its own, named under it, with no download bar', async () => {
    const onClose = vi.fn()
    render(<AttachmentViewerModal attachment={PICTURE} onClose={onClose} />)

    expect(screen.getByRole('img', { name: '#swap.png' })).toHaveAttribute('src', PICTURE.url)
    expect(screen.queryByText('Download')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close attachment viewer' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('should keep the bar with its download for any other file', () => {
    render(<AttachmentViewerModal attachment={PDF} onClose={vi.fn()} />)

    expect(screen.getByText('Download')).toBeInTheDocument()
  })

  it('should offer no remove unless asked to', () => {
    render(<AttachmentViewerModal attachment={PICTURE} onClose={vi.fn()} />)

    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument()
  })

  it('should take the open file off, picture or not, when the viewer offers it', async () => {
    const onRemove = vi.fn()
    const { rerender } = render(<AttachmentViewerModal attachment={PICTURE} onClose={vi.fn()} removal={{ onRemove }} />)

    await userEvent.click(screen.getByRole('button', { name: 'Remove #swap.png' }))
    rerender(<AttachmentViewerModal attachment={PDF} onClose={vi.fn()} removal={{ onRemove }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onRemove).toHaveBeenCalledTimes(2)
  })
})

describe('AttachmentRow', () => {
  it('should remove a file counted in "+N" from the viewer', async () => {
    const files = [1, 2, 3, 4, 5].map((n) => ({ ...PICTURE, id: `${n}`, name: `shot-${n}.png` }))
    const onRemove = vi.fn()
    render(<AttachmentRow attachments={files} onRemove={onRemove} />)

    await userEvent.click(screen.getByRole('button', { name: 'View 2 more' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove shot-5.png' }))

    expect(onRemove).toHaveBeenCalledWith(files[4])
  })
})
