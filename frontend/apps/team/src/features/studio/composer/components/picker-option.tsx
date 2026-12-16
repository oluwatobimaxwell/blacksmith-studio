import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'

interface Props {
  isActive: boolean
  isDisabled?: boolean
  onMark: () => void
  onPick: () => void
  children: ReactNode
}

/** One choice in a picker's list: marked by the pointer or the arrows, picked by a click. */
export function PickerOption({ isActive, isDisabled = false, onMark, onPick, children }: Props) {
  return (
    <Flex
      as="button"
      type="button"
      role="option"
      aria-selected={isActive}
      aria-disabled={isDisabled || undefined}
      disabled={isDisabled}
      data-active={isActive || undefined}
      align="center"
      w="full"
      textAlign="left"
      px="sm"
      py="6px"
      borderRadius="md"
      cursor={isDisabled ? 'not-allowed' : 'pointer'}
      bg={isActive ? 'surface.subtle' : 'transparent'}
      onMouseEnter={onMark}
      onClick={onPick}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      {children}
    </Flex>
  )
}
