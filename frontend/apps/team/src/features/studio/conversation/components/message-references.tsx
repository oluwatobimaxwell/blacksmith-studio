import { Flex } from '@blacksmith/ui-kit'
import { Wrap, WrapItem } from '@chakra-ui/react'
import { pathToOpen, type ParsedMessage } from '../../composer/utils/code-references'
import { useOpenCode } from '../../code/components/code-comments/open-code-context'
import { ReferenceChip } from '../../code/components/code-comments/reference-chip'
import { SnippetCard } from './snippet-card'

interface Props {
  message: ParsedMessage
  isSending?: boolean
}

/** The code a message pointed at, above its words: the files and folders as chips, and each run of lines quoted. */
export function MessageReferences({ message, isSending }: Props) {
  const openCode = useOpenCode()
  return (
    <>
      {message.paths.length > 0 && (
        <Wrap spacing="xs" justify="flex-end" opacity={isSending ? 0.7 : 1}>
          {message.paths.map((reference) => (
            <WrapItem key={reference.path}>
              <ReferenceChip
                reference={reference}
                onOpen={openCode ? () => openCode(pathToOpen(reference)) : undefined}
              />
            </WrapItem>
          ))}
        </Wrap>
      )}
      {message.snippets.length > 0 && (
        <Flex direction="column" align="flex-end" gap="sm" w="full">
          {message.snippets.map((snippet) => (
            <SnippetCard
              key={`${snippet.path}:${snippet.side}:${snippet.start}`}
              snippet={snippet}
              isSending={isSending}
              onOpen={openCode ? () => openCode(snippet.path, snippet.start) : undefined}
            />
          ))}
        </Flex>
      )}
    </>
  )
}
