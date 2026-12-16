import { downloadBlob } from '../../../utils/download-blob'

/**
 * The bulk-invite CSV shape, in one place so the modal's inline example
 * and the downloadable file never drift. The `email` header is optional
 * (the importer skips it when present, otherwise the first row is data);
 * every data row is one email in the first column.
 */
export const BULK_INVITE_SAMPLE_ROWS = [
  'email',
  'ada.lovelace@example.com',
  'grace.hopper@example.com',
  'alan.turing@example.com',
] as const

const SAMPLE_CSV = `${BULK_INVITE_SAMPLE_ROWS.join('\n')}\n`

/** Trigger a client-side download of `bulk-invite-sample.csv`. */
export function downloadBulkInviteSample(): void {
  downloadBlob(new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' }), 'bulk-invite-sample.csv')
}
