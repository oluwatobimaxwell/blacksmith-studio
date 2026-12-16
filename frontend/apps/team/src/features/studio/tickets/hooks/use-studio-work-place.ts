import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { Place } from '@blacksmith/common/place'
import { useStudioField } from '@/stores'
import { workPageAt } from '../utils/work-page-at'

/** Where a chat's Tickets tab has the project's work open, kept with the chat's view: the app's own address of the
 *  page, so its links still open the page itself in a new tab, moved in place. Its start until it is moved. A ticket
 *  opens whole over the work; a page the tab has none for, such as a sprint's plan, opens in the app. A move drops what
 *  a page kept in the address, such as the board's filters, as moving on the page itself does. */
export function useStudioWorkPlace(chatId: string, startHref: string): Place {
  const [pathname, setPathname] = useStudioField(chatId, 'work')
  const [, openTicket] = useStudioField(chatId, 'ticket')
  const [, setTab] = useStudioField(chatId, 'tickets')
  const [, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  return useMemo(
    () => ({
      pathname: pathname || startHref,
      go: (href) => {
        const path = new URL(href, window.location.origin).pathname
        const page = workPageAt(path)
        if (!page) return navigate(href)
        if (page.kind === 'ticket') return openTicket(page.taskId)
        setPathname(path)
        openTicket('')
        setTab('open')
        setSearchParams({}, { replace: true })
      },
      inPlace: true,
    }),
    [pathname, startHref, setPathname, openTicket, setTab, setSearchParams, navigate],
  )
}
