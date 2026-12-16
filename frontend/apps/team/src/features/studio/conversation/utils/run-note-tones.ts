/** A run note's mark, by how much the ending matters: a failure, a session ended for it, or just how it ended. */
export type RunNoteTone = 'danger' | 'warning' | 'neutral'

export const RUN_NOTE_TONES: Record<RunNoteTone, string> = {
  danger: 'danger',
  warning: 'warning',
  neutral: 'ink.faint',
}
