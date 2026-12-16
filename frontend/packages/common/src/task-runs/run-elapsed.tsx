import { Text } from '@blacksmith/ui-kit'
import { useElapsedSince } from '../hooks/use-elapsed-since'
import { formatElapsed } from '../utils'

/** How long a run has been going, ticking. Nothing until it has a start. */
export function RunElapsed({ since }: { since: number | null }) {
  const elapsed = useElapsedSince(since)
  if (elapsed === null) return null

  return (
    <Text as="span" fontFamily="mono" fontSize="12px" color="ink.subtle" sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {formatElapsed(elapsed)}
    </Text>
  )
}
