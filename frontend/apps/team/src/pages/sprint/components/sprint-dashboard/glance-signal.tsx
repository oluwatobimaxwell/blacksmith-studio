import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** One signal of the sprint's glance strip: its name, small, over its picture. */
export function GlanceSignal({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex direction="column" gap="sm" minW={0}>
      <Text as="span" variant="eyebrow" color="ink.faint">
        {label}
      </Text>
      {children}
    </Flex>
  )
}
