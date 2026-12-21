import { SquareMousePointer } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { SentElement } from '@/features/docs/utils/picked-element-in-message'

/** An element a message asks a change of: what it says, where to find it, and its size. */
export function SentPickedElement({ element }: { element: SentElement }) {
  return (
    <Flex align="flex-start" gap="sm" px="md" py="sm">
      <Flex color="ink.faint" pt="2px">
        <SquareMousePointer size={14} aria-hidden />
      </Flex>
      <Flex direction="column" gap="2px" minW={0} flex={1}>
        {element.text && (
          <Text fontSize="13px" color="ink" noOfLines={2}>
            “{element.text}”
          </Text>
        )}
        <Text variant="mono" fontSize="11px" color="ink.faint" noOfLines={1} title={element.selector}>
          {element.selector}
        </Text>
      </Flex>
      {element.size && (
        <Text variant="mono" fontSize="11px" color="ink.faint" flexShrink={0} pt="2px">
          {element.size}
        </Text>
      )}
    </Flex>
  )
}
