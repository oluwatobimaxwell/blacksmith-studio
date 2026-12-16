import { useEffect, useState } from 'react'

/**
 * Seconds since a server timestamp, ticking once a second.
 *
 * Counts from the moment the server recorded rather than from mount,
 * so a drawer opened five minutes into a review says five minutes and
 * not zero. `useDurationTick` counts from mount, which is right for a
 * call you just joined and wrong for a job that started without you.
 *
 * `null` when there is no timestamp — an entry written before the
 * registry carried a clock. Callers show nothing rather than "00:00",
 * which would be a claim.
 *
 * Shared rather than owned by the review drawer, where it started: the
 * in-progress drawer counts a run the same way, and two surfaces
 * reaching into one another's folders for a hook is how a folder
 * stops meaning anything.
 */
export function useElapsedSince(since: number | null): number | null {
  const [now, setNow] = useState(() => Date.now() / 1000)

  useEffect(() => {
    if (since === null) return
    const id = window.setInterval(() => setNow(Date.now() / 1000), 1000)
    return () => window.clearInterval(id)
  }, [since])

  if (since === null) return null
  return Math.max(0, Math.floor(now - since))
}
