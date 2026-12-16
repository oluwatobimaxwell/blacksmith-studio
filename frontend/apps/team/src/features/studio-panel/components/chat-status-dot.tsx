import { Box } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import { StatusDot } from '@/features/studio/screen/components/header/status-dot'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'

/** Where a chat stands, as the studio's header shows it, before its title: the header's dot, its words on hover and
 *  to screen readers. */
export function ChatStatusDot({ status }: { status: StudioStatus }) {
  return (
    <Tooltip label={status.text} openDelay={400} placement="right">
      <Box
        as="span"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        boxSize="14px"
        flexShrink={0}
        role="img"
        aria-label={status.text}
      >
        <StatusDot tone={status.tone} />
      </Box>
    </Tooltip>
  )
}
