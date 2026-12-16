import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

export interface TallyItem {
  key: string
  /** A dot or a small icon before the label. */
  mark: ReactNode
  label: string
  count: number
}

/** A short column of labelled counts, each with its mark; one faint line when there is nothing to count. */
export function TallyList({ items, empty }: { items: TallyItem[]; empty: string }) {
  if (items.length === 0) {
    return (
      <Text fontSize="12.5px" color="ink.faint">
        {empty}
      </Text>
    )
  }
  return (
    <Flex direction="column" gap="6px">
      {items.map((item) => (
        <Flex key={item.key} align="center" gap="sm">
          {item.mark}
          <Text as="span" fontSize="12.5px" color="ink.subtle" flex={1}>
            {item.label}
          </Text>
          <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.subtle">
            {item.count}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}
