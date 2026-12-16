import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  children: ReactNode
}

/** One fact about the project in an opened row: its name on the left, its value or control on the right. */
export function MemberProjectField({ label, children }: Props) {
  return (
    <Flex align="center" justify="space-between" gap="md" minH="28px">
      <Text as="span" fontSize="12px" color="ink.muted" flexShrink={0}>
        {label}
      </Text>
      <Flex align="center" minW={0} justify="flex-end">
        {children}
      </Flex>
    </Flex>
  )
}
