import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { FileViewer } from './file-viewer'
import { fileKind, fileNameFromUrl } from './utils'

const PDF = 'https://files.test/profile_cv/Ada_Obi__Resume.pdf?X-Amz-Signature=abc'

describe('FileViewer', () => {
  it('should show a PDF in a frame, named from its address, with a way to open it in its own tab', () => {
    render(<FileViewer isOpen onClose={vi.fn()} url={PDF} />)

    expect(screen.getByText('Ada Obi Resume.pdf')).toBeInTheDocument()
    expect(screen.getByTitle('Ada Obi Resume.pdf')).toHaveAttribute('src', expect.stringContaining('#view=FitH'))
    expect(screen.getByRole('link', { name: /open in new tab/i })).toHaveAttribute('href', PDF)
  })

  it('should show an image as an image under the name it is given', () => {
    render(<FileViewer isOpen onClose={vi.fn()} url="https://files.test/photo.png" name="Photo" />)

    expect(screen.getByRole('img', { name: 'Photo' })).toHaveAttribute('src', 'https://files.test/photo.png')
  })

  it('should offer its own tab for a file it cannot show', () => {
    render(<FileViewer isOpen onClose={vi.fn()} url="https://files.test/notes.docx" />)

    expect(screen.getByText("This file can't be shown here")).toBeInTheDocument()
  })

  it('should show what it is given under the file', () => {
    render(<FileViewer isOpen onClose={vi.fn()} url={PDF} footer={<button type="button">Start interview</button>} />)

    expect(screen.getByRole('button', { name: 'Start interview' })).toBeInTheDocument()
  })

  it('should open filling the screen, and let the reader make it smaller and back', async () => {
    render(<FileViewer isOpen onClose={vi.fn()} url={PDF} />)

    await userEvent.click(screen.getByLabelText('Exit full screen'))
    await userEvent.click(screen.getByLabelText('Full screen'))

    expect(screen.getByLabelText('Exit full screen')).toBeInTheDocument()
  })

  it('should show nothing while closed', () => {
    render(<FileViewer isOpen={false} onClose={vi.fn()} url={PDF} />)

    expect(screen.queryByText('Ada Obi Resume.pdf')).not.toBeInTheDocument()
  })
})

describe('file viewer utils', () => {
  it('should read the kind from the extension, ignoring the query', () => {
    expect(fileKind(PDF)).toBe('pdf')
    expect(fileKind('a/b.JPEG?x=1')).toBe('image')
    expect(fileKind('a/b.docx')).toBe('other')
  })

  it('should read a name from the address', () => {
    expect(fileNameFromUrl('https://x.test/a/My%20CV.pdf?sig=1')).toBe('My CV.pdf')
    expect(fileNameFromUrl('')).toBe('')
  })
})
