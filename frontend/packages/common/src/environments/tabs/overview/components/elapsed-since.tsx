import { useElapsedSince } from '../../../../hooks/use-elapsed-since'
import { formatDuration } from '../../../../utils/format-duration'

/** How long a deploy has run, ticking each second on its own so nothing around it renders again. */
export function ElapsedSince({ since }: { since: number }) {
  const elapsed = useElapsedSince(since)
  return <>{elapsed !== null ? ` · ${formatDuration(elapsed)}` : ''}</>
}
