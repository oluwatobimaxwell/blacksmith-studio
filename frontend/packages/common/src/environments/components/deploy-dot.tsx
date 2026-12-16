import { Box } from '@chakra-ui/react'
import type { PreviewStatus } from '@blacksmith/common/previews'
import { LiveDot } from '@blacksmith/ui-kit'

/** A deploy's status as a dot: its colour, or a plain grey one for a status that has none, such as stopped. */
export function DeployDot({ status }: { status: Pick<PreviewStatus, 'dot'> }) {
  return status.dot ? (
    <LiveDot intent={status.dot} size="md" />
  ) : (
    <Box w="6px" h="6px" borderRadius="full" bg="ink.faint" />
  )
}
