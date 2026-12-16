import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { TransitionGoContext } from '../components/transition-navigate/transition-contexts'

/** Going somewhere from a handler: as a transition under a `TransitionNavigateProvider`, plainly elsewhere. */
export function useTransitionGo() {
  const navigate = useNavigate()
  return useContext(TransitionGoContext) ?? navigate
}
