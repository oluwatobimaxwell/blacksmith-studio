import { Box, Flex } from '@chakra-ui/react'
import { Alert, Spinner, Text } from '@blacksmith/ui-kit'
import { useConsoleScroll } from './hooks/use-console-scroll'

interface Props {
  lines: string[]
  state: 'running' | 'done' | 'failed'
  /** What to say when it stopped badly. */
  reason?: string
  /** Shown before the job has printed anything. */
  emptyLabel?: string
  /** Roughly how many lines are visible before it scrolls. */
  rows?: number
}

/** How far the top and bottom lines fade as they leave. Enough to
 *  read as a soft edge, short enough not to eat a line. */
const FADE = '16px'

/**
 * What a long job is printing, as it prints it.
 *
 * A console rather than a list of named steps: the honest thing to put
 * in front of somebody waiting on `blacksmith init` is what it is
 * actually doing, and a step called "Writing your starter code" that
 * sits there for three minutes tells them nothing a spinner did not.
 *
 * No panel around it. A bordered box on a page that is already a
 * sequence of bordered boxes reads as one more thing to attend to,
 * and this is the one thing here nobody has to act on. Bare
 * monospace on the page is what a terminal looks like anyway.
 *
 * The scroll edge is a mask rather than a gradient overlay: an
 * overlay has to know the colour behind it, and the whole point of
 * this is not to assume one.
 *
 * It follows the tail unless the reader has scrolled up, which is the
 * one interaction a console owes them — scrolling back to read an
 * error only to be yanked to the bottom by the next line is how a log
 * viewer becomes unusable.
 */
export function JobConsole({ lines, state, reason = '', emptyLabel = 'Starting…', rows = 12 }: Props) {
  const scroll = useConsoleScroll(lines)
  // Only once there is something out of view. Masking a console short
  // enough to fit would dim its only line for no reason.
  const isScrolling = lines.length > rows
  const fade = `linear-gradient(to bottom, transparent, black ${FADE}, black calc(100% - ${FADE}), transparent)`

  return (
    <Flex direction="column" gap="sm">
      <Box
        ref={scroll.ref}
        onScroll={scroll.onScroll}
        maxH={`${rows * 1.6}em`}
        overflowY="auto"
        overflowX="auto"
        fontFamily="mono"
        fontSize="11.5px"
        lineHeight="1.6"
        sx={isScrolling ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
      >
        {lines.length === 0 ? (
          <Flex align="center" gap="sm" color="ink.faint">
            {state === 'running' && <Spinner size="xs" />}
            <Text as="span" fontFamily="mono" fontSize="11.5px">
              {emptyLabel}
            </Text>
          </Flex>
        ) : (
          lines.map((line, index) => (
            <Text
              // Console lines have no ids and the list only ever grows
              // at the end, so the index is stable for the life of a
              // run. A retry clears the whole list rather than editing
              // it.
              key={index}
              fontFamily="mono"
              fontSize="11.5px"
              color="ink.faint"
              whiteSpace="pre"
            >
              {line}
            </Text>
          ))
        )}
      </Box>

      {state === 'failed' && reason && <Alert intent="warning">{reason}</Alert>}
    </Flex>
  )
}
