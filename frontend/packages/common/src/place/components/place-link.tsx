import { forwardRef, type MouseEvent } from 'react'
import { Link as RouterLink, type LinkProps } from 'react-router-dom'
import { usePlace } from '../hooks/use-place'
import { isPlainClick } from '../utils/is-plain-click'

/** A link that stays where its pages are open: a plain click in a studio tab moves the tab, while a new tab or window
 *  opens the page itself. Anywhere else, an ordinary link. */
export const PlaceLink = forwardRef<HTMLAnchorElement, LinkProps>(function PlaceLink({ to, onClick, ...rest }, ref) {
  const place = usePlace()
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (!place.inPlace || event.defaultPrevented || !isPlainClick(event)) return
    event.preventDefault()
    place.go(String(to))
  }
  return <RouterLink ref={ref} to={to} onClick={follow} {...rest} />
})
