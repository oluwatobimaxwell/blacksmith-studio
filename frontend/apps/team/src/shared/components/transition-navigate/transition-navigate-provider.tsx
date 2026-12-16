import type { ReactNode } from 'react'
import { useTransitionNavigate } from '../../hooks/use-transition-navigate'
import { TransitionGoContext, TransitionPendingContext } from './transition-contexts'

/** Where the links and handlers under it go as a transition, the page being left kept on screen until the next is
 *  drawn; whether one is being drawn is read by what shows it alone. */
export function TransitionNavigateProvider({ children }: { children: ReactNode }) {
  const { isPending, navigate } = useTransitionNavigate()
  return (
    <TransitionGoContext.Provider value={navigate}>
      <TransitionPendingContext.Provider value={isPending}>{children}</TransitionPendingContext.Provider>
    </TransitionGoContext.Provider>
  )
}
