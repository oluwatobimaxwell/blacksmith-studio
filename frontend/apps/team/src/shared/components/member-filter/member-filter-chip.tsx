import { forwardRef, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'

interface Props {
  /** Who is picked, by their face. */
  face: ReactNode
  label: string
  hasFace: boolean
  isNarrowed: boolean
  'aria-label': string
}

/** The member filter as a quiet line naming who is picked, raised while it narrows anything. It holds one row, as
 *  `ActionMenu`'s button wraps what it holds in a block. */
export const MemberFilterChip = forwardRef<HTMLDivElement, Props>(function MemberFilterChip(
  { face, label, hasFace, isNarrowed, 'aria-label': ariaLabel, ...rest },
  ref,
) {
  return (
    <Box
      ref={ref}
      display="inline-flex"
      h="28px"
      pl={hasFace ? '4px' : 'sm'}
      pr="sm"
      maxW="200px"
      borderRadius="full"
      borderWidth="1px"
      borderColor={isNarrowed ? 'border' : 'transparent'}
      bg={isNarrowed ? 'surface.raised' : 'transparent'}
      color={isNarrowed ? 'ink' : 'ink.muted'}
      cursor="pointer"
      userSelect="none"
      transition="background-color 0.12s ease, color 0.12s ease"
      _hover={{ bg: 'surface.raised', color: 'ink' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '2px' }}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      {...rest}
    >
      <Flex as="span" align="center" gap="6px" h="full" minW={0} fontSize="13px" fontWeight={500} whiteSpace="nowrap">
        {face}
        <Box as="span" minW={0} isTruncated>
          {label}
        </Box>
        <Box as="span" display="inline-flex" flexShrink={0} color="ink.faint">
          <ChevronDown size={12} aria-hidden />
        </Box>
      </Flex>
    </Box>
  )
})
