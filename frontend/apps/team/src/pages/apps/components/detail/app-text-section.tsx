import { HStack, VStack } from '@chakra-ui/react'
import { Heading, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** On the title's right, such as the day it was released. */
  aside?: string
  /** Plain text; a blank line starts a new paragraph. */
  text: string
}

/** A titled block of an app's own words, such as its About or what is new in its version. */
export function AppTextSection({ title, aside, text }: Props) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <HStack justify="space-between" align="baseline">
        <Heading size="sm">{title}</Heading>
        {aside && (
          <Text variant="muted" fontSize="13px">
            {aside}
          </Text>
        )}
      </HStack>
      <Text variant="prose" whiteSpace="pre-line">
        {text}
      </Text>
    </VStack>
  )
}
