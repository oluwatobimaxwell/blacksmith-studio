import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  /** A count beside the title, such as how many have read it. */
  count?: number
  children: ReactNode
}

/** One part of a doc's details, under a small heading with what it counts. */
export function DetailsSection({ title, count, children }: Props) {
  return (
    <Flex direction="column" gap="sm">
      <Flex align="baseline" justify="space-between">
        <Text variant="eyebrow">{title}</Text>
        {count !== undefined && count > 0 && (
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
            {count}
          </Text>
        )}
      </Flex>
      {children}
    </Flex>
  )
}
