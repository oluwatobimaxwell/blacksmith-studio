import { useEffect } from 'react'
import { usePlace } from '../hooks/use-place'

/** Moves on to another page, where these pages are open, in place of this one. */
export function PlaceRedirect({ to }: { to: string }) {
  const { go } = usePlace()
  useEffect(() => {
    go(to, { replace: true })
  }, [go, to])
  return null
}
