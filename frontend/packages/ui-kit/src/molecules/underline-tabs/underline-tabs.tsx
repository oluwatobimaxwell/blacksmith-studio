import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface UnderlineTab<T extends string> {
  value: T
  label: ReactNode
  icon: ReactNode
  ariaLabel?: string
}

export interface UnderlineTabsProps<T extends string> {
  tabs: readonly UnderlineTab<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
}

/**
 * Tabs as a row of labels, the chosen one underlined on the rule beneath
 * them. The rule is the container's: the strip fills its height and draws
 * the underline over the container's bottom border.
 */
export function UnderlineTabs<T extends string>({ tabs, value, onChange, ariaLabel }: UnderlineTabsProps<T>) {
  return (
    <Flex role="tablist" aria-label={ariaLabel} h="full" gap="lg">
      {tabs.map((tab) => {
        const isSelected = tab.value === value
        return (
          <Flex
            key={tab.value}
            as="button"
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-label={tab.ariaLabel}
            onClick={() => onChange(tab.value)}
            position="relative"
            align="center"
            gap="6px"
            h="full"
            color={isSelected ? 'ink' : 'ink.faint'}
            transition="color 120ms ease"
            _hover={{ color: 'ink' }}
          >
            {tab.icon}
            <Text as="span" fontSize="13px" fontWeight={isSelected ? 600 : 500} color="inherit">
              {tab.label}
            </Text>
            {isSelected && (
              <Box position="absolute" left={0} right={0} bottom="-1px" h="2px" borderRadius="full" bg="ink" />
            )}
          </Flex>
        )
      })}
    </Flex>
  )
}
