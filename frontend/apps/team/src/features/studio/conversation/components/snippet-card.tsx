import { FileIcon, languageForPath } from '@blacksmith/common/codebase-explorer'
import { CodeViewer, Flex, Text } from '@blacksmith/ui-kit'
import { lineRangeLabel, type LinesReference } from '../../composer/utils/code-references'
import { splitPath } from '../../utils/split-path'

interface Props {
  snippet: LinesReference
  /** Fainter while the message is on its way. */
  isSending?: boolean
  /** Opens its file in the code, from the header. */
  onOpen?: () => void
}

/** Lines a message was about, quoted where they sit in their file, with what was said about them; its header opens
 *  the file in the code at those lines. */
export function SnippetCard({ snippet, isSending = false, onOpen }: Props) {
  const { name, folder } = splitPath(snippet.path)
  return (
    <Flex
      direction="column"
      w="full"
      maxW="min(100%, 560px)"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.canvas"
      overflow="hidden"
      opacity={isSending ? 0.7 : 1}
      transition="opacity 0.2s ease"
    >
      <Flex
        {...(onOpen ? { as: 'button' as const, type: 'button' as const } : {})}
        onClick={onOpen}
        aria-label={onOpen ? `Open ${snippet.path}` : undefined}
        w="full"
        textAlign="left"
        align="center"
        gap="sm"
        px="md"
        py="sm"
        bg="surface.raised"
        title={snippet.path}
        _hover={onOpen ? { bg: 'surface.subtle' } : undefined}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        <Flex flexShrink={0} color="ink.faint">
          <FileIcon name={snippet.path} />
        </Flex>
        <Flex align="baseline" gap="xs" minW={0} flex={1}>
          <Text as="span" fontSize="12px" fontFamily="mono" color="ink" flexShrink={0}>
            {name}
          </Text>
          {folder && (
            <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint" noOfLines={1} minW={0}>
              {folder}
            </Text>
          )}
        </Flex>
        <Text as="span" fontSize="11px" fontFamily="mono" color="ink.muted" flexShrink={0}>
          {lineRangeLabel(snippet.start, snippet.end)}
          {snippet.side === 'old' ? ' · before' : ''}
        </Text>
      </Flex>
      <CodeViewer
        code={snippet.code}
        language={languageForPath(snippet.path)}
        firstLineNumber={snippet.start}
        copyable={false}
        maxH="220px"
        h="auto"
        bg="surface.canvas"
        borderRadius="none"
      />
      {snippet.note && (
        <Text
          px="md"
          py="12px"
          fontSize="13.5px"
          lineHeight="1.6"
          color="ink"
          whiteSpace="pre-wrap"
          wordBreak="break-word"
          borderTop="1px solid"
          borderColor="border.subtle"
        >
          {snippet.note}
        </Text>
      )}
    </Flex>
  )
}
