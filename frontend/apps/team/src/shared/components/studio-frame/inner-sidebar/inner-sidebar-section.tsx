import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** Unset for the section at the top, which needs no name. */
  title?: string
  count?: number
  children: ReactNode
}

/** One group of an inner sidebar's rows, under its name and how many it holds. */
export function InnerSidebarSection({ title, count, children }: Props) {
  return (
    <Flex direction="column" gap="2px" role={title ? 'group' : undefined} aria-label={title}>
      {title && (
        <Flex align="baseline" justify="space-between" px="sm" pb="xs">
          <Text as="span" variant="eyebrow" fontSize="10.5px" color="ink.faint">
            {title}
          </Text>
          {count != null && (
            <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
              {count}
            </Text>
          )}
        </Flex>
      )}
      <VStack as="ul" align="stretch" spacing="2px" listStyleType="none">
        {children}
      </VStack>
    </Flex>
  )
}
