import { createContext } from 'react'
import type { Place } from './place'

/** The place the pages inside are open in; none where they move through the app's address. */
export const PlaceContext = createContext<Place | null>(null)
