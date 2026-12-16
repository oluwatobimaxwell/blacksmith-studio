import { afterEach, describe, expect, it, vi } from 'vitest'
import * as XLSX from 'xlsx'
import userEvent from '@testing-library/user-event'
import { fireEvent, render, screen, waitFor } from '@blacksmith/test-utils'
import { SheetViewer } from './sheet-viewer'
import { getAttachmentKind } from './utils'
import { ViewerBody as AttachmentViewerBody } from './viewer-renderers'

function serve(bytes: ArrayBuffer) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, arrayBuffer: () => Promise.resolve(bytes) }))
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('getAttachmentKind', () => {
  it('should read Word documents, spreadsheets and decks as their own kinds', () => {
    expect(getAttachmentKind({ id: '1', name: 'brief.docx' })).toBe('word')
    expect(getAttachmentKind({ id: '2', name: 'numbers.xlsx' })).toBe('sheet')
    expect(getAttachmentKind({ id: '3', name: 'export.csv', contentType: 'text/csv' })).toBe('sheet')
    expect(getAttachmentKind({ id: '4', name: 'deck.pptx' })).toBe('slides')
    expect(getAttachmentKind({ id: '5', name: 'old.ppt' })).toBe('other')
  })
})

describe('SheetViewer', () => {
  it('should show a CSV as a grid of its cells', async () => {
    serve(new TextEncoder().encode('Name,Seats\nAcme,12\nGlobex,4\n').buffer as ArrayBuffer)

    render(<SheetViewer src="https://files.test/export.csv" />)

    expect(await screen.findByText('Acme')).toBeInTheDocument()
    expect(screen.getByText('Seats')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it("should switch between a workbook's sheets", async () => {
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Plan'], ['Starter']]), 'Plans')
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Region'], ['Lagos']]), 'Regions')
    serve(XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer)
    const user = userEvent.setup()

    render(<SheetViewer src="https://files.test/numbers.xlsx" />)
    expect(await screen.findByText('Starter')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Regions' }))

    expect(await screen.findByText('Lagos')).toBeInTheDocument()
    expect(screen.queryByText('Starter')).not.toBeInTheDocument()
  })

  it('should say when a file cannot be read, and fetch it again on a retry', async () => {
    const fetched = vi.fn().mockResolvedValue({ ok: false, status: 404 })
    vi.stubGlobal('fetch', fetched)

    render(
      <AttachmentViewerBody
        attachment={{ name: 'missing.xlsx', url: 'https://files.test/missing.xlsx' } as never}
        kind="sheet"
      />,
    )

    expect(await screen.findByText("This file didn't load")).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Try again/ }))
    await waitFor(() => expect(fetched).toHaveBeenCalledTimes(2))
  })
})
