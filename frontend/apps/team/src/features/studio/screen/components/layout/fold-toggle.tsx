import type { ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { Box, type BoxProps } from '@chakra-ui/react'

interface Props extends Omit<BoxProps, 'onClick' | 'children'> {
  isOpen: boolean
  onToggle: () => void
  /** What it folds, said beside the chevron. */
  label: ReactNode
  /** The chevron after the label, pointing on from it, rather than before. */
  isChevronAfter?: boolean
}

/** A chevron and a label that fold something away and open it again. Styled by the caller for where it sits. */
export function FoldToggle({ isOpen, onToggle, label, isChevronAfter = false, ...rest }: Props) {
  const Chevron = isOpen ? ChevronDown : ChevronRight
  return (
    <Box
      as="button"
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      display="flex"
      alignItems="center"
      gap="xs"
      color="ink.faint"
      _hover={{ color: 'ink.muted' }}
      _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '1px' }}
      {...rest}
    >
      {!isChevronAfter && <Chevron size={12} aria-hidden />}
      {label}
      {isChevronAfter && <Chevron size={12} aria-hidden />}
    </Box>
  )
}
