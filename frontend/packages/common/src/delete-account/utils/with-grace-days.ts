/** What every deletion does, before what the app says it erases. `{days}` is the grace period. */
const GRACE_PERIOD_LINES = [
  'You are signed out now, and we send you nothing more.',
  'For {days} days your account waits. Sign in during that time and it stays, as it was.',
]

/** The grace period's lines, then the app's own, with `{days}` filled in. */
export function withGraceDays(lines: readonly string[], days: number): string[] {
  return [...GRACE_PERIOD_LINES, ...lines].map((line) => line.replace('{days}', String(days)))
}
