import { useSearchParams } from 'react-router-dom'
import { useStableCallback } from '@/shared/hooks'

/** Takes `name` off the address, the rest of it kept, so a reload does not act on it again. */
export function useDropParam(name: string): () => void {
  const [, setParams] = useSearchParams()
  return useStableCallback(() =>
    setParams(
      (was) => {
        const next = new URLSearchParams(was)
        next.delete(name)
        return next
      },
      { replace: true },
    ),
  )
}
