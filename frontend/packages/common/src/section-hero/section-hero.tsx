import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** The section's name, which the page's head already shows; it names the block for a screen reader. */
  eyebrow: string
  /** How the section stands, as its headline. */
  title: string
  /** What lies behind the headline, in a grey line. */
  line: string
  /** At the row's end, such as the page the section belongs to. */
  action?: ReactNode
  /** Under the line: the section's own picture of how it stands. */
  children?: ReactNode
}

/** The head of a section under its page's head, on the page with no panel round it: how it stands in one line and
 *  why in a grey one, the one move that fits at the end, and its picture under them. */
export function SectionHero({ eyebrow, title, line, action, children }: Props) {
  return (
    <VStack as="section" aria-label={eyebrow} align="stretch" spacing="md">
      <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} gap="md" wrap="wrap">
        <VStack align="stretch" spacing="2px" minW={0} flex={1}>
          <Text as="h2" fontSize="15px" fontWeight={500} color="ink">
            {title}
          </Text>
          <Text fontSize="13px" color="ink.muted">
            {line}
          </Text>
        </VStack>
        {action}
      </Flex>
      {children}
    </VStack>
  )
}
