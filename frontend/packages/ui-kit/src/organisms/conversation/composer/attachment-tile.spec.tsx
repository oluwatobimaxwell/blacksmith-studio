import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { AttachmentTile } from './attachment-tile'

const archive = { id: 'a1', file: new File(['x'.repeat(2048)], 'build-logs.zip', { type: 'application/zip' }) }

describe('AttachmentTile', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:build-logs')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => vi.restoreAllMocks())

  it('should show a file by its name, kind and size', () => {
    render(<AttachmentTile attachment={archive} onRemove={vi.fn()} />)

    expect(screen.getByText('build-logs')).toBeInTheDocument()
    expect(screen.getByText('ZIP · 2.0 KB')).toBeInTheDocument()
  })

  it('should open the file in the viewer, and let go of its local address on closing', async () => {
    render(<AttachmentTile attachment={archive} onRemove={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'View build-logs.zip' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('build-logs.zip')
    await userEvent.keyboard('{Escape}')

    await vi.waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:build-logs'))
  })

  it('should take the file off with its cross', async () => {
    const onRemove = vi.fn()
    render(<AttachmentTile attachment={archive} onRemove={onRemove} />)

    await userEvent.click(screen.getByRole('button', { name: 'Remove build-logs.zip' }))

    expect(onRemove).toHaveBeenCalledOnce()
  })
})
