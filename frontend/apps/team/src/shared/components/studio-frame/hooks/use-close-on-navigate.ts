import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Closes a sheet once the person goes somewhere from it. */
export function useCloseOnNavigate(close: () => void) {
  const { pathname, search } = useLocation()
  useEffect(() => close(), [pathname, search, close])
}
