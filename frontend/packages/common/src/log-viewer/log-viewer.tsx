import { ArrowDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Text, VirtualList } from '@blacksmith/ui-kit'
import { useConsoleScroll } from '@blacksmith/common/job-console'
import type { LogSource } from '../log-snippet/log-snippet'
import { LogRow } from './log-row'
import { LogPickComposer } from './log-pick-composer'
import { useLogSelection } from './use-log-selection'

export interface LogViewerLine {
  /** Left of the text: a line number or a time. */
  gutter: string
  text: string
  /** The service that printed it, tagged in its colour. */
  service?: string
  serviceColor?: string
}

interface Props {
  lines: LogViewerLine[]
  emptyLabel: string
  maxH?: string
  /** Wide enough for what the gutter holds: line numbers or times. */
  gutterW?: string
  /** Where the lines came from: given, and with a chat beside the log to take them, lines are picked from their
   *  numbers and handed to it. */
  source?: LogSource
}

/** One line's height before it is measured: a line of 12px text at 1.7. */
const LINE_PX = 20

/** Lines of output the way a terminal shows them, on a dark ground in colour, only those in view drawn: each line's
 *  service in its own, the parts of a message the eye looks for, and errors and warnings marked at their edge. Where
 *  it says where its lines came from and a chat is beside it, lines are picked from their numbers as in a file's
 *  code, and go to the chat from the box that opens under them. It
 *  follows the newest line until the reader scrolls up, then offers the way back. */
export function LogViewer({ lines, emptyLabel, maxH = '520px', gutterW = '64px', source }: Props) {
  const scroll = useConsoleScroll(lines)
  const selection = useLogSelection(lines, source)
  const serviceW = lines.some((line) => line.service) ? '96px' : undefined

  return (
    <Box position="relative" bg="night.sunken" fontFamily="mono" fontSize="12px" lineHeight="1.7">
      {lines.length === 0 ? (
        <Text px={{ base: 'md', md: 'lg' }} py="md" fontFamily="mono" fontSize="12px" color="slate.500">
          {emptyLabel}
        </Text>
      ) : (
        <VirtualList
          items={lines}
          // Output only grows at the end, so the index is stable.
          renderItem={(line, index) => (
            <Box>
              <LogRow
                line={line}
                gutterW={gutterW}
                serviceW={serviceW}
                index={index}
                isPicked={selection.isPicked(index)}
                onPress={selection.canPick ? selection.press : undefined}
                onEnter={selection.canPick ? selection.enter : undefined}
              />
              {selection.openUnder === index && <LogPickComposer selection={selection} />}
            </Box>
          )}
          estimateSize={LINE_PX}
          overscan={20}
          maxH={maxH}
          py="sm"
          scrollRef={scroll.ref}
          onScroll={scroll.onScroll}
        />
      )}
      {!scroll.isFollowing && lines.length > 0 && (
        <Button
          position="absolute"
          bottom="md"
          right="lg"
          size="xs"
          variant="primary"
          leftIcon={<ArrowDown size={12} aria-hidden />}
          onClick={scroll.jumpToLatest}
          boxShadow="lg"
        >
          Jump to latest
        </Button>
      )}
    </Box>
  )
}
