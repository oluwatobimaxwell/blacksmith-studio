import { useEffect, useState } from 'react'

/** Whether `ms` has passed since this mounted, for a wait that should say more once it runs long. */
export function useTakesLong(ms: number): boolean {
  const [isLong, setLong] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setLong(true), ms)
    return () => window.clearTimeout(timer)
  }, [ms])
  return isLong
}
