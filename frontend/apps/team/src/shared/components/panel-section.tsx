import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Beside the label: how many there are. */
  count?: number
  /** At the label's right end: the one thing done with the section, such as managing it. */
  action?: ReactNode
  children: ReactNode
}

/** A labelled part of a detail: what it is called, how many it holds and its action on one line, then what it says. */
export function PanelSection({ label, count, action, children }: Props) {
  return (
    <Flex direction="column" gap="sm">
      <Flex align="center" gap="sm" minH="20px">
        <Text variant="eyebrow" color="ink.faint">
          {label}
        </Text>
        {count !== undefined && count > 0 && (
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
            {count}
          </Text>
        )}
        {action && <Flex ml="auto">{action}</Flex>}
      </Flex>
      {children}
    </Flex>
  )
}
