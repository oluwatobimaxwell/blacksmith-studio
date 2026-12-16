import { Check } from 'lucide-react'
import { ChatCardRow, Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  lines: readonly string[]
  /** Made: each change ticked. Until then they are numbered, in the order they will be made. */
  isMade: boolean
}

/** What the proposal changes, one change to a row. */
export function AgentProposalChanges({ lines, isMade }: Props) {
  return (
    <>
      {lines.map((line, index) => (
        <ChatCardRow key={index} direction="row" align="flex-start" gap="sm" py="10px">
          <Flex
            as="span"
            mt="2px"
            boxSize="16px"
            flexShrink={0}
            align="center"
            justify="center"
            borderRadius="full"
            fontSize="10px"
            fontWeight={600}
            borderWidth={isMade ? 0 : '1px'}
            borderColor="border"
            bg={isMade ? 'success.soft' : 'transparent'}
            color={isMade ? 'success' : 'ink.faint'}
            aria-hidden
          >
            {isMade ? <Check size={10} /> : index + 1}
          </Flex>
          <Text as="span" fontSize="13px" lineHeight="1.55" color="ink">
            {line}
          </Text>
        </ChatCardRow>
      ))}
    </>
  )
}
