import { HStack, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Divider, Heading, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** Beside the title, how many it lists. */
  count?: number
  /** On the right of the title, such as a button for the whole part. */
  aside?: ReactNode
  children: ReactNode
}

/** One part of an app's page: a title, with how many it lists, over a rule, then what it says. */
export function AppDetailSection({ title, count, aside, children }: Props) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <HStack justify="space-between" spacing="md">
        <HStack spacing="xs" align="baseline">
          <Heading size="sm">{title}</Heading>
          {count !== undefined && (
            <Text as="span" fontSize="14px" color="ink.faint">
              {count}
            </Text>
          )}
        </HStack>
        {aside}
      </HStack>
      <Divider variant="subtle" />
      {children}
    </VStack>
  )
}
