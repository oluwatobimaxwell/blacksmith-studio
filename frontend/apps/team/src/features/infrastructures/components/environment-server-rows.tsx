import pluralize from 'pluralize'
import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { ServerRow } from '@blacksmith/common/infrastructures'

interface Props {
  rows: ServerRow[]
  /** How many more there are than the rows listed. */
  more: number
}

/** An environment's servers under its card, the worst first: each with how it stands and its address. */
export function EnvironmentServerRows({ rows, more }: Props) {
  return (
    <>
      {rows.map((row) => (
        <Flex key={row.id} align="center" gap="sm" minW={0}>
          <LiveDot intent={row.intent} size="sm" pulse={false} />
          <Text as="span" fontSize="12px" color="ink" flex={1} minW={0} noOfLines={1}>
            {row.name}
          </Text>
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0} noOfLines={1}>
            {row.line}
          </Text>
        </Flex>
      ))}
      {more > 0 && (
        <Text as="span" fontSize="11.5px" color="ink.faint">
          {`and ${pluralize('more server', more, true)}`}
        </Text>
      )}
    </>
  )
}
