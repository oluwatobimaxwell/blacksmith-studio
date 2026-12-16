import { useEffect, useMemo, useState } from 'react'
import { useFetchedFile } from './use-fetched-file'

/** Rows past this are left out of a preview: enough to read a sheet by, few enough to draw at once. */
export const SHEET_PREVIEW_ROWS = 1000

/** One cell of a sheet, as the preview reads it. */
export type SheetCell = string | number | boolean | null
type XlsxModule = typeof import('xlsx')
type Workbook = ReturnType<XlsxModule['read']>

type WorkbookState =
  | { status: 'loading' }
  | { status: 'ready'; xlsx: XlsxModule; workbook: Workbook }
  | { status: 'error'; message: string }

/** A spreadsheet (Excel, OpenDocument or CSV) read in the browser: its sheets, the one open, and that sheet's rows.
 *  The reader is loaded only when a spreadsheet is opened. */
export function useWorkbook(src: string) {
  const file = useFetchedFile<ArrayBuffer>(src, 'bytes')
  const [state, setState] = useState<WorkbookState>({ status: 'loading' })
  const [sheet, setSheet] = useState<string | null>(null)

  useEffect(() => {
    if (file.status === 'error') setState({ status: 'error', message: file.message })
    if (file.status !== 'ready') return
    let cancelled = false
    import('xlsx')
      .then((xlsx) => {
        const workbook = xlsx.read(file.data, { type: 'array', dense: true })
        if (!cancelled) setState({ status: 'ready', xlsx, workbook })
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: error instanceof Error ? error.message : 'read_failed' })
      })
    return () => {
      cancelled = true
    }
  }, [file])

  const names = state.status === 'ready' ? state.workbook.SheetNames : []
  const open = sheet && names.includes(sheet) ? sheet : (names[0] ?? null)
  const rows = useMemo<SheetCell[][]>(() => {
    const worksheet = state.status === 'ready' && open ? state.workbook.Sheets[open] : undefined
    if (state.status !== 'ready' || !worksheet) return []
    const rows = state.xlsx.utils.sheet_to_json<SheetCell[]>(worksheet, {
      header: 1,
      blankrows: false,
      defval: '',
      raw: false,
    })
    return rows.slice(0, SHEET_PREVIEW_ROWS + 1)
  }, [state, open])

  return {
    status: state.status,
    names,
    open,
    setOpen: setSheet,
    rows: rows.slice(0, SHEET_PREVIEW_ROWS),
    isCut: rows.length > SHEET_PREVIEW_ROWS,
  }
}
