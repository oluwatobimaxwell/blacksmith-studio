import { useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { studioActions } from './studio-actions'
import { placeKeptIn, withPlace } from './studio-entry'
import { placeKeyOf, placeOfKey } from './studio-place'
import { EMPTY_STUDIO_VIEW } from './studio-view'
import { useStudioStore } from './studio-store'

/** The shown chat's moves in the studio as the browser's history, none while no chat is shown: each new place, a tab opened or shown or something opened in
 *  one, is a new entry, and Back and Forward put the chat back where that entry had it. An entry without a place, as
 *  one arrived at or whose address was changed in place, has the chat's place written into it. */
export function useStudioHistory(chatId: string) {
  const location = useLocation()
  const navigate = useNavigate()
  const type = useNavigationType()
  const view = useStudioStore((state) => state.views[chatId])
  const place = useMemo(() => placeKeyOf({ ...EMPTY_STUDIO_VIEW, ...view }), [view])
  const seenKey = useRef<string | null>(null)

  useEffect(() => {
    if (!chatId) return
    const hasArrived = seenKey.current !== location.key
    seenKey.current = location.key
    const kept = placeKeptIn(location.state, chatId)
    if (kept === place) return
    if (hasArrived && kept && type === 'POP') {
      studioActions.update(chatId, placeOfKey(kept))
      return
    }
    const { pathname, search, hash } = location
    navigate(
      { pathname, search, hash },
      { replace: !kept || hasArrived, state: withPlace(location.state, chatId, place) },
    )
  }, [location, chatId, place, type, navigate])
}
