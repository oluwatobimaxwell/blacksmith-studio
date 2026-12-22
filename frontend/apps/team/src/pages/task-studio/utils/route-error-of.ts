import { getStatusCode } from '@blacksmith/api'

const ANSWERED = { 403: 'Forbidden', 404: 'Not Found' } as const

/** What a loader throws for a failed lookup: a ticket that is not there, or not theirs to see, as the router's own
 *  answer, which the error screen names by its status; anything else as it came, for the screen's reload. */
export function routeErrorOf(error: unknown): unknown {
  const status = getStatusCode(error)
  return status in ANSWERED
    ? new Response(null, { status, statusText: ANSWERED[status as keyof typeof ANSWERED] })
    : error
}
