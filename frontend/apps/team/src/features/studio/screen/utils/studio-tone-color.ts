import type { StudioStatus } from './studio-status'

/** The colour a session's still dot is drawn in, for each way it stands. Working pulses instead. */
export const TONE_COLOR: Record<StudioStatus['tone'], string> = {
  working: 'success',
  waiting: 'warning',
  ready: 'success',
  idle: 'ink.faint',
}
