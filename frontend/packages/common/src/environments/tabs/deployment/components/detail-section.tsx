import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Divider, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** What the section is about, in a few words. */
  line?: string
  children: ReactNode
}

/** A titled group of rows, the rows ruled apart. */
export function DetailSection({ title, line, children }: Props) {
  return (
    <VStack align="stretch" spacing="xs">
      <VStack align="flex-start" spacing="2px">
        <Text variant="eyebrow">{title}</Text>
        {line && (
          <Text fontSize="12px" color="ink.faint">
            {line}
          </Text>
        )}
      </VStack>
      <VStack align="stretch" spacing={0} divider={<Divider />}>
        {children}
      </VStack>
    </VStack>
  )
}
