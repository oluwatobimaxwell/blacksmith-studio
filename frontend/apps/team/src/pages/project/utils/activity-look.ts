import type { TeammateActivity } from './team-at-work'

/** The presence dot's colour token for what a teammate is doing. */
export const ACTIVITY_DOT: Record<TeammateActivity, string> = {
  working: 'success',
  queued: 'warning',
  person: 'ink.faint',
  idle: 'ink.faint',
}
