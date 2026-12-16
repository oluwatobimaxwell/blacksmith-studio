import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** A short word in place of results: nothing matched, or the search could not run. */
export function SearchNote({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <Flex direction="column" align="center" gap="xs" px="md" py="xl" color="ink.faint" textAlign="center">
      {icon}
      <Text fontSize="12.5px" color="ink.muted">
        {text}
      </Text>
    </Flex>
  )
}
