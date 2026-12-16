import { useContext } from 'react'
import type { Place } from '../utils/place'
import { PlaceContext } from '../utils/place-context'
import { useRouterPlace } from './use-router-place'

/** Where to move from here: the place pages are kept in inside a `PlaceScope`, the app's address anywhere else. */
export function usePlace(): Place {
  const router = useRouterPlace()
  return useContext(PlaceContext) ?? router
}
