import { X } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'

/** Over the threats while a place is picked on the map: which, and the way back to the whole project. */
export function ThreatsPlace({ label, onShowAll }: { label: string; onShowAll: () => void }) {
  return (
    <Flex align="center" justify="space-between" gap="sm" px="sm">
      <Text fontSize="12.5px" color="ink.muted" noOfLines={1} minW={0}>
        In {label}
      </Text>
      <Button variant="subtle" size="xs" leftIcon={<X size={12} aria-hidden />} onClick={onShowAll} flexShrink={0}>
        Show all
      </Button>
    </Flex>
  )
}
