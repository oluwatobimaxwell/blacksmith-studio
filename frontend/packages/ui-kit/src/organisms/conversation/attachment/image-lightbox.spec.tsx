import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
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
})
