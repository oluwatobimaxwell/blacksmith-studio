import type { RefObject } from 'react'
import pluralize from 'pluralize'
import { Check, Copy } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { IconButton, LiveDot, Skeleton, Text } from '@blacksmith/ui-kit'
import type { TerminalSegment } from '../utils/terminal-segment'
import { useTerminalColors } from '../hooks/use-terminal-colors'
import { LogLine } from './log-line'

interface Props {
  command: string
  lines: TerminalSegment[][]
  isCutShort: boolean
  isRunning: boolean
  isLoading: boolean
  startedAt: string | null
  copy: () => void
  hasCopied: boolean
  /** Kept on its last line while the command writes and the reader is at its end. */
  scrollRef: RefObject<HTMLDivElement | null>
}

const MONO = { fontFamily: 'mono', fontSize: '12.5px', lineHeight: '1.6' } as const

/**
 * A command and what it wrote, as a terminal shows it: a window on the kit's
 * own surfaces, the command at the prompt, its output in a terminal's colours
 * beneath, and a cursor while it still runs. Fills where it is put, edge to edge.
 */
export function CommandLog({
  command,
  lines,
  isCutShort,
  isRunning,
  isLoading,
  startedAt,
  copy,
  hasCopied,
  scrollRef,
}: Props) {
  const colors = useTerminalColors()
  return (
    <Flex direction="column" flex={1} minH={0} bg="surface.canvas" color="ink" overflow="hidden">
      <Flex
        align="center"
        gap="sm"
        px="md"
        h="34px"
        flexShrink={0}
        bg="surface.subtle"
        borderBottom="1px solid"
        borderColor="border.subtle"
      >
        <Flex gap="6px" aria-hidden>
          {['#ff5f57', '#febc2e', '#28c840'].map((dot) => (
            <Box key={dot} boxSize="10px" borderRadius="full" bg={dot} opacity={0.85} />
          ))}
        </Flex>
        <Text {...MONO} fontSize="11.5px" color="ink.faint" flex={1} textAlign="center" noOfLines={1}>
          bash
        </Text>
        <IconButton
          aria-label={hasCopied ? 'Copied' : 'Copy the output'}
          icon={hasCopied ? <Check size={13} /> : <Copy size={13} />}
          size="xs"
          variant="ghost"
          isDisabled={lines.length === 0}
          onClick={copy}
        />
      </Flex>

      <Box ref={scrollRef} flex={1} minH="120px" overflowY="auto" px="md" py="sm" {...MONO}>
        <Box whiteSpace="pre-wrap" wordBreak="break-all" mb="xs">
          <Box as="span" color={colors.green} fontWeight={700}>
            ${' '}
          </Box>
          <Box as="span" color="ink" fontWeight={500}>
            {command}
          </Box>
        </Box>
        {isLoading ? (
          <Skeleton height="80px" borderRadius="sm" />
        ) : (
          <>
            {isCutShort && (
              <Box color="ink.faint" fontStyle="italic">
                {isRunning
                  ? '… earlier output shows once the command finishes'
                  : '… only the end of the output was kept'}
              </Box>
            )}
            {lines.map((segments, index) => (
              <LogLine key={index} segments={segments} colors={colors} />
            ))}
            {!isRunning && lines.length === 0 && <Box color="ink.faint">(no output)</Box>}
            {isRunning && (
              <Box
                as="span"
                display="inline-block"
                w="0.6em"
                h="1.1em"
                bg="ink"
                verticalAlign="text-bottom"
                aria-hidden
                sx={{
                  animation: 'terminal-caret 1s steps(2, start) infinite',
                  '@keyframes terminal-caret': { to: { visibility: 'hidden' } },
                }}
              />
            )}
          </>
        )}
      </Box>

      <Flex
        align="center"
        gap="sm"
        px="md"
        h="28px"
        flexShrink={0}
        bg="surface.subtle"
        borderTop="1px solid"
        borderColor="border.subtle"
      >
        {isRunning && <LiveDot intent="working" />}
        <Text as="span" fontSize="11px" fontWeight={600} color={isRunning ? 'ink' : 'ink.muted'}>
          {isRunning ? 'Running' : 'Finished'}
        </Text>
        {startedAt && (
          <Text as="span" fontSize="11px" color="ink.faint">
            · started {startedAt}
          </Text>
        )}
        <Text
          as="span"
          {...MONO}
          fontSize="11px"
          color="ink.faint"
          ml="auto"
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {pluralize('line', lines.length, true)}
        </Text>
      </Flex>
    </Flex>
  )
}
