import { format, parseISO } from 'date-fns'

/** A day the reader can put in a diary: "Fri 2 Oct". "" when the
 *  input is missing or unparseable. */
export function formatDayDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = parseISO(iso)
  if (Number.isNaN(date.getTime())) return ''
  return format(date, 'EEE d MMM')
}
