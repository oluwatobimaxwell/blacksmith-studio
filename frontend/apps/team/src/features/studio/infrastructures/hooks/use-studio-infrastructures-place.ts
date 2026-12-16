import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Place } from '@blacksmith/common/place'
import { useStudioField } from '@/stores'

/** Where a chat's Infrastructures tab is open, kept with the chat's view: the Infrastructures page's own address, so
 *  its links still open the page in a new tab, moved in place. Its start until it is moved. A move drops what a page
 *  kept in the address, such as the tab open on Settings, as moving on the page itself does. */
export function useStudioInfrastructuresPlace(chatId: string, sectionHref: string): Place {
  const [pathname, setPathname] = useStudioField(chatId, 'infrastructures')
  const [, setSearchParams] = useSearchParams()
  return useMemo(
    () => ({
      pathname: pathname || sectionHref,
      go: (href) => {
        setPathname(new URL(href, window.location.origin).pathname)
        setSearchParams({}, { replace: true })
      },
      inPlace: true,
    }),
    [pathname, sectionHref, setPathname, setSearchParams],
  )
}
