import pluralize from 'pluralize'
import { ScrollText } from 'lucide-react'
import { Divider, Flex, Surface, Text } from '@blacksmith/ui-kit'
import { logLineCount, type LogSnippet } from '@blacksmith/common/log-snippet'
import { SentLogSnippet } from './sent-log-snippet'

interface Props {
  logs: readonly LogSnippet[]
  /** Fainter while the message is on its way. */
  isSending?: boolean
}

/** The log lines a message handed over to look into, as a card above its words, each run under where it came from. */
export function SentLogs({ logs, isSending = false }: Props) {
  return (
    <Surface
      p={0}
      w="full"
      maxW="560px"
      borderRadius="lg"
      overflow="hidden"
      opacity={isSending ? 0.7 : 1}
      transition="opacity 0.2s ease"
    >
      <Flex
        align="center"
        gap="xs"
        px="md"
        py="xs"
        bg="surface.subtle"
        borderBottom="1px solid"
        borderColor="border.subtle"
        color="ink.muted"
      >
        <ScrollText size={13} aria-hidden />
        <Text as="span" fontSize="12px" fontWeight={600} color="inherit">
          {pluralize('log line', logLineCount(logs), true)} to look into
        </Text>
      </Flex>
      {logs.map((snippet, index) => (
        <Flex key={`${index}:${snippet.key}`} direction="column">
          {index > 0 && <Divider borderColor="border.subtle" />}
          <SentLogSnippet snippet={snippet} />
        </Flex>
      ))}
    </Surface>
  )
}
