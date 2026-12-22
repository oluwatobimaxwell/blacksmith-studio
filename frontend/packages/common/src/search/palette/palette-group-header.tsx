import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface PaletteGroupHeaderProps {
  label: string
  action?: ReactNode
}

export function PaletteGroupHeader({ label, action }: PaletteGroupHeaderProps) {
  return (
    <Flex align="center" justify="space-between" gap="sm" px="sm" pt="md" pb="xs" minH="32px">
      <Text as="span" fontSize="12px" fontWeight={500} color="ink.faint">
        {label}
      </Text>
      {action}
    </Flex>
  )
}
