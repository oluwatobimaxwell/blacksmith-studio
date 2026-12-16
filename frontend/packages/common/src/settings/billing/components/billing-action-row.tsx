import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { RecordRow, Text } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  label: string
  /** What is behind the row, in a line. */
  hint: string
  /** Where it stands right now: a count, a threshold, or nothing set.
   *  Omitted when the row has nothing to report. */
  value?: string
  /** True when `value` is the absence of a setting rather than one. */
  isUnset?: boolean
  ariaLabel: string
  onClick: () => void
}

/** One of the things you can do with a wallet, and where that thing
 *  currently stands. */
export function BillingActionRow({ icon, label, hint, value, isUnset = false, ariaLabel, onClick }: Props) {
  return (
    <RecordRow
      title={label}
      subtitle={hint}
      start={
        <Flex align="center" justify="center" boxSize="30px" borderRadius="md" bg="surface.subtle" color="ink.subtle">
          {icon}
        </Flex>
      }
      end={
        value && (
          <Text
            fontSize="12.5px"
            fontFamily={isUnset ? undefined : 'mono'}
            color={isUnset ? 'ink.faint' : 'ink.subtle'}
            whiteSpace="nowrap"
          >
            {value}
          </Text>
        )
      }
      onClick={onClick}
      aria-label={ariaLabel}
    />
  )
}
