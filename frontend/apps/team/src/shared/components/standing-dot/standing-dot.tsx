import { Box } from '@chakra-ui/react'
import { LiveDot, type LiveDotIntent } from '@blacksmith/ui-kit'

/** A status dot, pulsing while something runs, or a grey one for something with nothing to say for itself, such as never deployed. */
export function StandingDot({ dot }: { dot: LiveDotIntent | null }) {
  if (dot) return <LiveDot intent={dot} size="sm" pulse={dot === 'working'} />
  return <Box w="7px" h="7px" borderRadius="full" bg="ink.faint" flexShrink={0} aria-hidden />
}
