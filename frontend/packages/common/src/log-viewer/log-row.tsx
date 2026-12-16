import { memo } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { LOG_LEVEL_LOOKS } from './log-colors'
import { logLevel } from './log-level'
import { LogGutter } from './log-gutter'
import { LogLineText } from './log-line-text'
import { edgeShadow } from './edge-shadow'
import { sameLogRow } from './same-log-row'
import type { LogViewerLine } from './log-viewer'
import { skippedCount, skippedLabel } from './skipped-line'

interface Props {
  line: LogViewerLine
  gutterW: string
  /** Wide enough for the service names, when lines carry them. */
  serviceW?: string
  /** Its place among the lines shown, for picking it. */
  index: number
  /** Picked to hand to the chat. */
  isPicked?: boolean
  /** Starts a pick from its number, or stretches the last to it with Shift; none where lines are not picked. */
  onPress?: (index: number, extend: boolean) => void
  /** The pointer crossing it while a pick is dragged. */
  onEnter?: (index: number) => void
}

/** One line of a log: its number or time (where lines are picked, what picks it, with a plus as the pointer passes),
 *  the service that printed it in its colour, and what it printed, tinted and barred at its edge when picked, else
 *  marked there when it reads as a warning or an error; or, where lines were let go unread, how many. Drawn again only
 *  when its line, or whether it is picked, changes. */
export const LogRow = memo(function LogRow({
  line,
  gutterW,
  serviceW,
  index,
  isPicked = false,
  onPress,
  onEnter,
}: Props) {
  const skipped = skippedCount(line.text)
  if (skipped !== null) {
    return (
      <HStack px={{ base: 'md', md: 'lg' }} py="xs" spacing="sm" color="yellow.300">
        <Box flex={1} h="1px" bg="whiteAlpha.200" />
        <Text as="span" fontFamily="mono" fontSize="11.5px" color="inherit">
          {skippedLabel(skipped)}
        </Text>
        <Box flex={1} h="1px" bg="whiteAlpha.200" />
      </HStack>
    )
  }
  const look = LOG_LEVEL_LOOKS[logLevel(line.text)]
  return (
    <HStack
      align="flex-start"
      spacing="md"
      px={{ base: 'md', md: 'lg' }}
      role={onPress ? 'group' : undefined}
      bg={isPicked ? 'whiteAlpha.200' : look.bg}
      boxShadow={edgeShadow(isPicked ? 'slate.100' : look.edge)}
      _hover={{ bg: isPicked ? 'whiteAlpha.200' : 'whiteAlpha.50' }}
      onMouseEnter={onEnter ? () => onEnter(index) : undefined}
    >
      <LogGutter line={line} gutterW={gutterW} index={index} isPicked={isPicked} onPress={onPress} />
      {serviceW && (
        <Text
          as="span"
          fontFamily="mono"
          fontSize="12px"
          fontWeight={600}
          color={line.serviceColor}
          w={serviceW}
          flexShrink={0}
          noOfLines={1}
          title={line.service}
        >
          {line.service}
        </Text>
      )}
      <LogLineText message={line.text} />
    </HStack>
  )
}, sameLogRow)
