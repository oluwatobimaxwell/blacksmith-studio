import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { FileDropZone } from './file-drop-zone'
import { FilePickButton } from './file-pick-button'
import { matchesAccept } from './utils'

const PDF = new File(['%PDF'], 'resume.pdf', { type: 'application/pdf' })
const TXT = new File(['x'], 'notes.txt', { type: 'text/plain' })

describe('FileDropZone', () => {
  it('should show what dropping does while files are dragged over any part of it', () => {
    render(
      <FileDropZone label="Drop to upload" onFiles={vi.fn()}>
        <p>Inside</p>
      </FileDropZone>,
    )

    fireEvent.dragEnter(screen.getByText('Inside'), { dataTransfer: { types: ['Files'] } })
    expect(screen.getByText('Drop to upload')).toBeInTheDocument()
    fireEvent.dragLeave(screen.getByText('Inside'), { dataTransfer: { types: ['Files'] } })
    expect(screen.queryByText('Drop to upload')).not.toBeInTheDocument()
  })

  it('should hand over the files it accepts and turn away the rest', () => {
    const onFiles = vi.fn()
    const onReject = vi.fn()
    render(
      <FileDropZone label="Drop" accept="application/pdf" onFiles={onFiles} onReject={onReject}>
        <p>Inside</p>
      </FileDropZone>,
    )

    fireEvent.drop(screen.getByText('Inside'), { dataTransfer: { files: [PDF, TXT], types: ['Files'] } })

    expect(onFiles).toHaveBeenCalledWith([PDF])
    expect(onReject).toHaveBeenCalledWith([TXT])
  })

  it('should take nothing while disabled', () => {
    const onFiles = vi.fn()
    render(
      <FileDropZone label="Drop" isDisabled onFiles={onFiles}>
        <p>Inside</p>
      </FileDropZone>,
    )

    fireEvent.drop(screen.getByText('Inside'), { dataTransfer: { files: [PDF], types: ['Files'] } })

    expect(onFiles).not.toHaveBeenCalled()
  })
})

describe('FilePickButton', () => {
  it('should hand over the files picked', async () => {
    const onFiles = vi.fn()
    render(
      <FilePickButton inputLabel="Choose a resume" accept="application/pdf" onFiles={onFiles}>
        Choose a PDF
      </FilePickButton>,
    )

    await userEvent.upload(screen.getByLabelText('Choose a resume'), PDF)

    expect(onFiles).toHaveBeenCalledWith([PDF])
  })
})

describe('matchesAccept', () => {
  it('should match by type, by wildcard, and by extension, and let anything in with no list', () => {
    expect(matchesAccept(PDF, 'application/pdf')).toBe(true)
    expect(matchesAccept(new File([''], 'a.png', { type: 'image/png' }), 'image/*')).toBe(true)
    expect(matchesAccept(new File([''], 'CV.PDF'), '.pdf')).toBe(true)
    expect(matchesAccept(TXT, 'application/pdf,.pdf')).toBe(false)
    expect(matchesAccept(TXT)).toBe(true)
  })
})
