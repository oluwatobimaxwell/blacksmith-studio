import { useContext } from 'react'
import { TransitionPendingContext } from '../components/transition-navigate/transition-contexts'

/** Whether a page gone to under the nearest `TransitionNavigateProvider` is still being drawn. */
export function useTransitionPending() {
  return useContext(TransitionPendingContext)
}
