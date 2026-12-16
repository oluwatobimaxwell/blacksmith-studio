import { createElement } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'

/** A small figure in a row: a mark and a count, said in full in its tooltip; faint at nought. */
export function IconCount({ icon, count, label }: { icon: LucideIcon; count: number; label: string }) {
  return (
    <Tooltip label={label}>
      <Flex align="center" gap="xs" w="40px" color={count ? 'ink.subtle' : 'ink.faint'} aria-label={label}>
        {createElement(icon, { size: 13, 'aria-hidden': true })}
        <Text as="span" fontFamily="mono" fontSize="12px" color="inherit">
          {count}
        </Text>
      </Flex>
    </Tooltip>
  )
}
