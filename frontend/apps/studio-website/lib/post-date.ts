const POST_DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** A post's ISO date as it is read: "2 December 2026". */
export function formatPostDate(isoDate: string): string {
  return POST_DATE.format(new Date(`${isoDate}T00:00:00Z`))
}
