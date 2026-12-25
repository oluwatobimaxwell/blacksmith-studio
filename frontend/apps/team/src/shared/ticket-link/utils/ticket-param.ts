/** The search param holding the ticket open in the drawer, on whatever page is under it. */
export const TICKET_PARAM = 'ticket'
/** The open ticket's discussion tab, and its test case open beside it, kept in the address with it. */
export const TICKET_FOCUS_PARAM = 'focus'
export const TICKET_CASE_PARAM = 'ticketCase'

/** What the open ticket keeps in the address beside it, dropped as it closes or another opens. */
export const TICKET_VIEW_PARAMS = [TICKET_FOCUS_PARAM, TICKET_CASE_PARAM] as const

/** `search` with the ticket open, fresh, or, for none, closed; what the page under it keeps stays. */
export function ticketSearch(search: string | URLSearchParams, taskId: string): URLSearchParams {
  const params = new URLSearchParams(search)
  for (const key of [TICKET_PARAM, ...TICKET_VIEW_PARAMS]) params.delete(key)
  if (taskId) params.set(TICKET_PARAM, taskId)
  return params
}

/** `pathname` with the ticket open over it. */
export function ticketHref(pathname: string, taskId: string, search: string | URLSearchParams = ''): string {
  return `${pathname}?${ticketSearch(search, taskId).toString()}`
}
