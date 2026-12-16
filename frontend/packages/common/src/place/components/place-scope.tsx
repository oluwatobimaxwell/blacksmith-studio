import type { ReactNode } from 'react'
import type { Place } from '../utils/place'
import { PlaceContext } from '../utils/place-context'

/** Keeps the pages inside in a place of their own, such as a studio tab's, rather than the app's address. */
export function PlaceScope({ place, children }: { place: Place; children: ReactNode }) {
  return <PlaceContext.Provider value={place}>{children}</PlaceContext.Provider>
}
