import { forwardRef, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { ChevronDown, Plus, X } from 'lucide-react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface FilterChipProps {
  /** The filter dimension's name (e.g. "Developer"). */
  label: string
  /** Display string of the active selection (e.g. "Alice"). Omit to
   *  render the inactive `+ Label` form. */
  value?: ReactNode
  /** Optional leading icon for the inactive form. Defaults to a
   *  small `+` so the chip reads as "add this filter". */
  icon?: ReactElement
  /** Fires when the user clears an active selection (X click). When
   *  omitted on an active chip, the clear-X is hidden. */
  onClear?: () => void
  /** Fires when the body is clicked (open the picker popover). */
  onClick?: () => void
  /** Pass `true` to keep the chip visually pressed (popover open). */
  isOpen?: boolean
}

/**
 * Linear-style filter chip — a pill button that reads as either a
 * suggestion ("+ Developer") when no value is set, or as a
 * value-bearing pill ("Developer: Alice ✕") once the user picks one.
 *
 * The clear-X has its own click handler that stops propagation so the
 * popover doesn't open when the user is clearing the selection.
 */
export const FilterChip = forwardRef<HTMLButtonElement, FilterChipProps>(function FilterChip(
  { label, value, icon, onClear, onClick, isOpen = false },
  ref,
) {
  const isActive = value !== undefined && value !== null && value !== ''

  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      align="center"
      gap="xs"
      h="30px"
      px="sm"
      borderRadius="full"
      bg={isActive ? 'brand.soft' : isOpen ? 'surface.hover' : 'transparent'}
      border="1px solid"
      borderColor={isActive ? 'brand.line' : 'border.subtle'}
      color={isActive ? 'brand.text' : 'ink.muted'}
      cursor="pointer"
      _hover={{
        bg: isActive ? 'brand.soft' : 'surface.hover',
        borderColor: isActive ? 'brand.line' : 'border.line',
        color: isActive ? 'brand.text' : 'ink',
      }}
      transition="background 0.14s ease, border-color 0.14s ease, color 0.14s ease"
      onClick={onClick}
    >
      {isActive ? (
        <>
          <Text as="span" fontSize="12px" fontWeight={500} color="brand.text" whiteSpace="nowrap">
            {label}:
          </Text>
          <Text
            as="span"
            fontSize="12px"
            fontWeight={600}
            color="brand.text"
            whiteSpace="nowrap"
            maxW="180px"
            isTruncated
          >
            {value}
          </Text>
          {onClear && (
            <Box
              as="span"
              role="button"
              tabIndex={0}
              aria-label={`Clear ${label} filter`}
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              w="16px"
              h="16px"
              ml="2px"
              borderRadius="full"
              color="brand.text"
              _hover={{ bg: 'brand.line' }}
              onClick={(e: MouseEvent<HTMLElement>) => {
                e.stopPropagation()
                onClear()
              }}
              onKeyDown={(e: KeyboardEvent<HTMLElement>) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onClear()
                }
              }}
            >
              <X size={11} aria-hidden />
            </Box>
          )}
        </>
      ) : (
        <>
          <Box as="span" display="inline-flex" color="ink.faint">
            {icon ?? <Plus size={11} aria-hidden />}
          </Box>
          <Text as="span" fontSize="12px" fontWeight={500} whiteSpace="nowrap">
            {label}
          </Text>
          <Box as="span" display="inline-flex" color="ink.faint">
            <ChevronDown size={11} aria-hidden />
          </Box>
        </>
      )}
    </Flex>
  )
})
