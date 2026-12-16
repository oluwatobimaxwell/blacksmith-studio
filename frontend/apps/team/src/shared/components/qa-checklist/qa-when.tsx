import { Text, Tooltip } from '@blacksmith/ui-kit'
import { formatTaskDateTime, formatTaskRelative } from '@blacksmith/common'

/** When something happened, relative, with the exact time on hover: the ticket's other tabs read the same. */
export function QaWhen({ at }: { at: string | null }) {
  return (
    <Tooltip label={formatTaskDateTime(at)} openDelay={300}>
      <Text as="span" fontSize="11.5px" color="ink.faint">
        {formatTaskRelative(at)}
      </Text>
    </Tooltip>
  )
}
