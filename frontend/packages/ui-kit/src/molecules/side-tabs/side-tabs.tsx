import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import type { UnderlineTab } from '../underline-tabs'

export interface SideTabsProps<T extends string> {
  tabs: readonly UnderlineTab<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  /** What the open tab shows, beside the list on a wide screen and under it on a phone. */
  children: ReactNode
}

/**
 * A page's own sections as a list down its left side, the open one on a
 * soft fill, and what it shows beside them, as Claude's settings are laid
 * out. On a phone the list turns into a row that scrolls sideways, above.
 */
export function SideTabs<T extends string>({ tabs, value, onChange, ariaLabel, children }: SideTabsProps<T>) {
  return (
    <Flex direction={{ base: 'column', md: 'row' }} align="flex-start" gap={{ base: 'lg', md: 'xxl' }}>
      <Flex
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="vertical"
        direction={{ base: 'row', md: 'column' }}
        gap="2px"
        w={{ base: 'full', md: '180px' }}
        flexShrink={0}
        overflowX={{ base: 'auto', md: 'visible' }}
        position={{ md: 'sticky' }}
        top={{ md: 'lg' }}
      >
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
              align="center"
              gap="sm"
              flexShrink={0}
              px="md"
              py="6px"
              borderRadius="md"
              textAlign="left"
              bg={isSelected ? 'surface.subtle' : 'transparent'}
              color={isSelected ? 'ink' : 'ink.muted'}
              transition="background 120ms ease, color 120ms ease"
              _hover={{ bg: 'surface.subtle', color: 'ink' }}
              _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '1px' }}
            >
              {tab.icon}
              <Text as="span" fontSize="14px" fontWeight={isSelected ? 500 : 400} color="inherit" whiteSpace="nowrap">
                {tab.label}
              </Text>
            </Flex>
          )
        })}
      </Flex>
      <Box role="tabpanel" flex={1} minW={0} w="full">
        {children}
      </Box>
    </Flex>
  )
}
