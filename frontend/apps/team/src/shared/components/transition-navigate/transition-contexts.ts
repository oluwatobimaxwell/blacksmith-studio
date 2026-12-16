import { createContext } from 'react'
import type { NavigateOptions, To } from 'react-router-dom'

/** Going somewhere as a transition, for the links and handlers under a `TransitionNavigateProvider`; none outside one. */
export const TransitionGoContext = createContext<((to: To, options?: NavigateOptions) => void) | null>(null)

/** Whether a page gone to under the provider is still being drawn. Apart from `TransitionGoContext`, so that only what
 *  shows it is drawn again as it changes. */
export const TransitionPendingContext = createContext(false)
