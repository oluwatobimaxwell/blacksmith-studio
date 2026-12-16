import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { FileUploadDialog } from '../file-upload-dialog'

const SPEC = new File(['# spec'], 'spec.md', { type: 'text/markdown' })
const DECK = new File(['%PDF'], 'deck.pdf', { type: 'application/pdf' })

function renderDialog(props: Partial<Parameters<typeof FileUploadDialog>[0]> = {}) {
  const onUpload = props.onUpload ?? vi.fn((_files: File[], onDone: (isIn: boolean) => void) => onDone(true))
  const onClose = props.onClose ?? vi.fn()
  render(<FileUploadDialog isOpen title="Upload files" onClose={onClose} onUpload={onUpload} {...props} />)
  return { onUpload, onClose }
}

describe('FileUploadDialog', () => {
  it('should send every file picked, then close', async () => {
    const user = userEvent.setup()
    const { onUpload, onClose } = renderDialog({ multiple: true })

    await user.upload(screen.getByLabelText('Choose files'), [SPEC, DECK])
    expect(screen.getByText('spec.md')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Upload' }))

    expect(onUpload).toHaveBeenCalledWith([SPEC, DECK], expect.any(Function))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('should keep only the last file where it takes one', async () => {
    const user = userEvent.setup()
    renderDialog()

    await user.upload(screen.getByLabelText('Choose a file'), SPEC)
    await user.upload(screen.getByLabelText('Choose a file'), DECK)

    expect(screen.queryByText('spec.md')).not.toBeInTheDocument()
    expect(screen.getByText('deck.pdf')).toBeInTheDocument()
  })

  it('should let a picked file be taken back out before sending', async () => {
    const user = userEvent.setup()
    renderDialog({ multiple: true })

    await user.upload(screen.getByLabelText('Choose files'), [SPEC, DECK])
    await user.click(screen.getByRole('button', { name: 'Remove spec.md' }))

    expect(screen.queryByText('spec.md')).not.toBeInTheDocument()
    expect(screen.getByText('deck.pdf')).toBeInTheDocument()
  })

  it('should stay open with the files when sending fails', async () => {
    const user = userEvent.setup()
    const { onClose } = renderDialog({
      onUpload: vi.fn((_files: File[], onDone: (isIn: boolean) => void) => onDone(false)),
    })

    await user.upload(screen.getByLabelText('Choose a file'), DECK)
    await user.click(screen.getByRole('button', { name: 'Upload' }))

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByText('deck.pdf')).toBeInTheDocument()
  })

  it('should not send until a file is picked', () => {
    renderDialog()

    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled()
  })
})
