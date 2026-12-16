import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { LogSnippet } from '@blacksmith/common/log-snippet'

/** One run of log lines a message handed over: which log and lines, of what, what was asked of them, and the lines
 *  themselves. */
export function SentLogSnippet({ snippet }: { snippet: LogSnippet }) {
  return (
    <Flex direction="column" gap="xs" px="md" py="sm" minW={0}>
      <Flex align="baseline" gap="sm" minW={0}>
        <Text as="span" fontSize="13px" fontWeight={600} color="ink" flexShrink={0}>
          {snippet.title}
        </Text>
        <Text as="span" fontSize="12px" color="ink.muted" noOfLines={1} minW={0} title={snippet.where}>
          {snippet.range} · {snippet.where}
        </Text>
      </Flex>
      {snippet.note && (
        <Text fontSize="13px" color="ink" whiteSpace="pre-wrap" wordBreak="break-word">
          {snippet.note}
        </Text>
      )}
      <Box bg="night.sunken" borderRadius="md" px="sm" py="xs" maxH="160px" overflow="auto">
        {snippet.lines.map((line, index) => (
          <Text key={index} fontFamily="mono" fontSize="11px" lineHeight="1.6" color="slate.300" whiteSpace="pre">
            {line}
          </Text>
        ))}
      </Box>
    </Flex>
  )
}
