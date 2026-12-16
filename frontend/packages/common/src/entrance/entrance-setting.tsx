import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface EntranceSettingProps {
  label: string
  children: ReactNode
}

/**
 * One line of "how this will go": what it is on the left, what it is
 * set to on the right.
 *
 * These used to be the page's main event — the medium was two large
 * cards you clicked to begin, so choosing how to be taught and choosing
 * to begin were the same gesture and could not be undone or reviewed.
 * As rows they are what they always were: settings you glance at,
 * change if they are wrong, and then start.
 */
export function EntranceSetting({ label, children }: EntranceSettingProps) {
  return (
    <Flex align="center" justify="space-between" gap="md" w="full" minH="34px">
      <Text variant="muted" color="ink.muted" flexShrink={0}>
        {label}
      </Text>
      <Flex align="center" justify="flex-end" minW={0}>
        {children}
      </Flex>
    </Flex>
  )
}
