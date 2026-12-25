import { useLocation, useSearchParams } from 'react-router-dom'
import { useStableCallback } from '@/shared/hooks'
import { ticketDrawerActions } from '@/stores'
import { TICKET_PARAM, ticketHref, ticketSearch } from '../utils/ticket-param'

/** The ticket open in the drawer, from anywhere: kept in the address over the page under it, so it survives a reload
 *  and Back closes it. Every ticket link and click opens it through here. */
export function useTicketDrawer() {
  const [params, setParams] = useSearchParams()
  const { pathname, search } = useLocation()
  // The drawer answers at once; the page under it re-renders for the new address after.
  const go = useStableCallback((taskId: string, replace: boolean) => {
    ticketDrawerActions.showAhead(taskId)
    setParams((current) => ticketSearch(current, taskId), { replace })
  })
  return {
    taskId: params.get(TICKET_PARAM) ?? '',
    open: useStableCallback((taskId: string) => go(taskId, false)),
    /** Another ticket in this one's place, so Back still closes the drawer rather than stepping back through them. */
    step: useStableCallback((taskId: string) => go(taskId, true)),
    close: useStableCallback(() => go('', false)),
    /** A link opening the ticket over this page. */
    hrefOf: useStableCallback((taskId: string) => ticketHref(pathname, taskId, search)),
  }
}
