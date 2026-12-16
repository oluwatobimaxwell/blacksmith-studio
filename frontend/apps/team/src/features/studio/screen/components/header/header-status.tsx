import { Flex, Text } from '@blacksmith/ui-kit'
import type { StudioStatus } from '../../utils/studio-status'
import { StatusDot } from './status-dot'

/** Where the session stands, in a line under the title: a pulse while something happens. */
export function HeaderStatus({ status }: { status: StudioStatus }) {
  return (
    <Flex align="center" gap="6px" minW={0} role="status">
      <StatusDot tone={status.tone} />
      <Text fontSize="11.5px" color="ink.muted" noOfLines={1}>
        {status.text}
      </Text>
    </Flex>
  )
}
