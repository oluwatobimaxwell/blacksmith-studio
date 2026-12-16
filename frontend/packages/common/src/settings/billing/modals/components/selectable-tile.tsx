import type { ReactNode } from 'react'
import type { BoxProps } from '@chakra-ui/react'
import { Surface } from '@blacksmith/ui-kit'

interface SelectableTileProps extends Omit<BoxProps, 'onSelect'> {
  isSelected: boolean
  isDisabled?: boolean
  onSelect: () => void
  children: ReactNode
}

/**
 * The bordered thing you press to choose one of several: the amounts,
 * and the ways to pay. One definition, so both pickers behave the
 * same. Selection is the ink border and a raised fill; `aria-pressed`
 * says it to assistive tech. Layout is the caller's.
 */
export function SelectableTile({ isSelected, isDisabled, onSelect, children, ...rest }: SelectableTileProps) {
  return (
    <Surface
      as="button"
      type="button"
      disabled={isDisabled}
      onClick={onSelect}
      aria-pressed={isSelected}
      display="flex"
      textAlign="left"
      px="lg"
      py="md"
      borderRadius="lg"
      borderColor={isSelected ? 'ink' : undefined}
      bg={isSelected ? 'surface.raised' : undefined}
      boxShadow={isSelected ? '0 0 0 1px var(--chakra-colors-ink)' : undefined}
      cursor={isDisabled ? 'not-allowed' : 'pointer'}
      opacity={isDisabled ? 0.5 : 1}
      transition="border-color 0.14s ease, background 0.14s ease, box-shadow 0.14s ease"
      _hover={isDisabled || isSelected ? {} : { borderColor: 'border', bg: 'surface.raised' }}
      _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
      {...rest}
    >
      {children}
    </Surface>
  )
}
