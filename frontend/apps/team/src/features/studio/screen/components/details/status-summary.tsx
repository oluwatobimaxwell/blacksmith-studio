import { Flex, Text } from '@blacksmith/ui-kit'
import type { StudioStatus } from '../../utils/studio-status'
import { StatusDot } from '../header/status-dot'

/** At the top of the details: where the work stands, and since when. */
export function StatusSummary({ status, since }: { status: StudioStatus; since: string }) {
  return (
    <Flex direction="column" gap="4px" role="status">
      <Flex align="center" gap="sm">
        <StatusDot tone={status.tone} />
        <Text fontSize="15px" fontWeight={600} color="ink" noOfLines={1}>
          {status.text}
        </Text>
      </Flex>
      <Text fontSize="12.5px" color="ink.muted" pl="14px">
        {since}
      </Text>
    </Flex>
  )
}
