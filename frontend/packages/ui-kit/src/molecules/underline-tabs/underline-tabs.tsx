import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface UnderlineTab<T extends string> {
  value: T
  label: ReactNode
  icon?: ReactNode
  ariaLabel?: string
}

export interface UnderlineTabsProps<T extends string> {
  tabs: readonly UnderlineTab<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  /** `md` for a page's own views, in its head: every label in ink, told apart by the underline alone. */
  size?: 'sm' | 'md'
}

const LABEL = {
  sm: { fontSize: '13px', idle: 'ink.faint', selectedWeight: 600 },
  md: { fontSize: '14px', idle: 'ink', selectedWeight: 500 },
}

/**
 * Tabs as a row of labels, the chosen one underlined on the rule beneath
 * them. The rule is the container's: the strip fills its height and draws
 * the underline over the container's bottom border.
 */
export function UnderlineTabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
  size = 'sm',
}: UnderlineTabsProps<T>) {
  const label = LABEL[size]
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
            color={isSelected ? 'ink' : label.idle}
            transition="color 120ms ease"
            _hover={{ color: 'ink' }}
          >
            {tab.icon}
            <Text
              as="span"
              fontSize={label.fontSize}
              fontWeight={isSelected ? label.selectedWeight : 500}
              color="inherit"
              whiteSpace={size === 'md' ? 'nowrap' : undefined}
            >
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
