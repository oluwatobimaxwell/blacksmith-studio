import type { ReactNode } from 'react'
import { Flex, Wrap, WrapItem } from '@chakra-ui/react'
import { Avatar, Heading, Text } from '@blacksmith/ui-kit'
import { Kbd } from '@/shared/components/kbd'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'
import type { StarterPrompt } from '../../utils/starter-prompt'
import type { ChatIntro } from '../../utils/chat-intro'
import type { StudioPerson } from '../../../run/utils/run-clock/studio-cast'
import { StarterPromptChip } from './starter-prompt-chip'

/** The chat's bar sits over this space, so the foot is padded by its height too: the whole lands in the middle of the
 *  window, not of what is left under the bar. */
const CENTRED_UNDER_BAR = `calc(var(--chakra-space-xxl) + ${BAR_HEIGHT})`

interface Props {
  intro: ChatIntro
  /** The ways offered to open the chat, such as its skills. */
  starters: readonly StarterPrompt[]
  /** Whether the chat has skills to type `/` for. */
  hasSkills?: boolean
  teammate: StudioPerson
  /** Over the composer, where the chat came from, such as the plain chat it was started from. */
  header?: ReactNode
  /** The composer, set in the middle of the page until the chat starts. */
  composer: ReactNode
  /** Puts a skill's command in the composer to start with; left out when the reader cannot chat. */
  onStart?: (message: string) => void
  /** Under it all, things to start from, such as what waits on the reader. */
  below?: ReactNode
}

/**
 * Before anything is said: what the chat is about and who it is with, the composer in the middle of the page, and a row of
 * quiet ways to open the chat. Once a message is sent the chat takes the page and the composer its foot.
 */
export function EmptyConversation({
  intro,
  starters,
  hasSkills = true,
  teammate,
  header,
  composer,
  onStart,
  below,
}: Props) {
  return (
    <Flex flex={1} minH={0} overflowY="auto" px="lg">
      <Flex
        direction="column"
        justify="center"
        gap="lg"
        w="full"
        maxW="680px"
        mx="auto"
        pt="xxl"
        pb={CENTRED_UNDER_BAR}
      >
        <Flex direction="column" align="center" gap="md" textAlign="center">
          <Avatar name={teammate.name} src={teammate.avatarUrl ?? undefined} size="lg" />
          <Flex direction="column" align="center" gap="xs" maxW="full">
            <Text fontSize="12.5px" color="ink.muted" noOfLines={1} maxW="full">
              {intro.code && (
                <Text as="span" fontFamily="mono" color="ink.faint" mr="xs">
                  {intro.code}
                </Text>
              )}
              {intro.title}
            </Text>
            <Heading size="lg">{intro.question}</Heading>
          </Flex>
        </Flex>

        <Flex direction="column" gap="md">
          {header}
          {composer}
          <Wrap spacing="xs" justify="center">
            {starters.map((prompt) => (
              <WrapItem key={prompt.command}>
                <StarterPromptChip prompt={prompt} onPick={onStart} />
              </WrapItem>
            ))}
          </Wrap>
          <Text fontSize="12px" color="ink.faint" textAlign="center">
            {intro.branchNote}
            {onStart && hasSkills && (
              <>
                {' '}
                Type <Kbd>/</Kbd> for skills.
              </>
            )}
          </Text>
        </Flex>

        {below}
      </Flex>
    </Flex>
  )
}
