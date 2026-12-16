import type { MergeTone } from './pr-status-copy'

/** The colour each word on merging is drawn in. */
export const MERGE_TONE_COLOR: Record<MergeTone, string> = {
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  muted: 'ink.faint',
  running: 'ink.faint',
}
