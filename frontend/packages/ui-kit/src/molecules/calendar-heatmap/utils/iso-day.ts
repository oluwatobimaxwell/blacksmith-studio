const DAY_MS = 24 * 60 * 60 * 1000

/** A calendar day as a UTC timestamp, so stepping through days never
 *  meets a daylight-saving gap. */
export function parseIsoDay(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`)
}

export function formatIsoDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

export function addDays(time: number, days: number): number {
  return time + days * DAY_MS
}
