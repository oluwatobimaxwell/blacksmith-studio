import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** What a picker's list says when it has nothing to offer, under an icon. */
export function PickerEmpty({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Flex direction="column" align="center" gap="xs" py="lg" color="ink.faint">
      {icon}
      <Text fontSize="12.5px" color="ink.muted" textAlign="center">
        {children}
      </Text>
    </Flex>
  )
}
