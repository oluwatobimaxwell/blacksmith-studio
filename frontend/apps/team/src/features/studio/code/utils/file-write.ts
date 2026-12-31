import type { FileSaveOutcome } from '@/api/ws-v2'
import { FILE_SAVE_REFUSAL } from './file-save-copy'

/** How a write into the machine went: the machine's answer, with the file's new sha256 once saved and the machine's
 *  copy's when it had moved on; no answer in time; or refused before it was sent, in the endpoint's words. */
export type FileWrite =
  | { outcome: FileSaveOutcome; sha: string; theirsSha: string }
  | { outcome: 'unanswered' }
  | { outcome: 'not_sent'; message: string }

/** Why a write did not save the file, in words for a toast. */
export function fileWriteRefusal(written: FileWrite): string {
  if (written.outcome === 'not_sent') return written.message
  if (written.outcome === 'saved' || written.outcome === 'changed') return FILE_SAVE_REFUSAL.failed
  return FILE_SAVE_REFUSAL[written.outcome]
}
