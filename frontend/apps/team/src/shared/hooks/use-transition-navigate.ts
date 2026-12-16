import { useTransition } from 'react'
import { useNavigate, type NavigateOptions, type To } from 'react-router-dom'
import { useStableCallback } from '@blacksmith/common/hooks'

/** Going to another page as a transition: the page being left stays on screen, and usable, while the one going to is
 *  drawn, however heavy, and `isPending` says so until it is shown. */
export function useTransitionNavigate() {
  const navigate = useNavigate()
  const [isPending, startTransition] = useTransition()
  const go = useStableCallback((to: To, options?: NavigateOptions) =>
    startTransition(async () => {
      await navigate(to, options)
    }),
  )
  return { isPending, navigate: go }
}
