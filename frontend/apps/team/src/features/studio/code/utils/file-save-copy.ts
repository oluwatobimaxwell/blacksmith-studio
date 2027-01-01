import type { FileSaveOutcome } from '@/api/ws-v2'

/** What a toast says about a save that did not write the file, or got no answer. `changed` is not here: it opens the
 *  two versions. */
export const FILE_SAVE_REFUSAL: Record<Exclude<FileSaveOutcome, 'saved' | 'changed'> | 'unanswered', string> = {
  gone: 'This file was deleted on the agent computer. Your changes are still here.',
  refused: 'This file cannot be edited here.',
  failed: 'The agent computer could not be reached. Try saving again.',
  no_machine: 'The agent computer stopped before the file was saved. Start it and save again.',
  unanswered: 'The agent computer did not answer. Your changes are still here: try saving again.',
}

/** How long a save waits for the machine's answer before it is given up, so a lost one never leaves it saving. */
export const SAVE_ANSWER_MS = 30_000

/** How long a header says a file was saved before the word fades. */
export const SAVED_SHOWN_MS = 2_000
