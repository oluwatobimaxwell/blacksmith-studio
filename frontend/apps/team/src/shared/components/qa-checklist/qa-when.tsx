import { Text, Tooltip } from '@blacksmith/ui-kit'
import { formatTaskDateTime, formatTaskRelative } from '@blacksmith/common'

interface Props {
  at: string | null
  /** Inside a line of text, at its size; on its own, smaller. */
  isInline?: boolean
}

/** When something happened, relative, with the exact time on hover: the ticket's other tabs read the same. */
export function QaWhen({ at, isInline = false }: Props) {
  return (
    <Tooltip label={formatTaskDateTime(at)} openDelay={300}>
      <Text as="span" fontSize={isInline ? 'inherit' : '11.5px'} color="ink.faint">
        {formatTaskRelative(at)}
      </Text>
    </Tooltip>
  )
}
