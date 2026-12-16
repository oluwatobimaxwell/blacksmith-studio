import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Place } from '../utils/place'

/** The app's address, moving through it. */
export function useRouterPlace(): Place {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  return useMemo(() => ({ pathname, go: navigate, inPlace: false }), [pathname, navigate])
}
