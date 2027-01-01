import { useEffect, useState } from 'react'

/** Whether `isOn` has held for `ms` without a break, for a wait or a fault that should only show once it runs long;
 *  false again as soon as it stops. */
export function useHeldFor(isOn: boolean, ms: number): boolean {
  const [isHeld, setHeld] = useState(false)
  useEffect(() => {
    if (!isOn) return setHeld(false)
    const timer = window.setTimeout(() => setHeld(true), ms)
    return () => window.clearTimeout(timer)
  }, [isOn, ms])
  return isOn && isHeld
}
