import { Box, Input, InputGroup, InputLeftElement, InputRightElement, type InputProps } from '@chakra-ui/react'
import { Search, X } from 'lucide-react'
import { forwardRef } from 'react'

export interface SearchInputProps extends Omit<InputProps, 'type'> {
  onClear?: () => void
}

/**
 * Sizing belongs to the group, not the field.
 *
 * The props spread onto the inner `Input`, so a `maxW` used to narrow
 * the field while leaving the group around it full width — which wraps
 * the box onto its own line and, because `InputRightElement` is
 * positioned against the *group*, strands the clear button at the far
 * end of the row. The type said `maxW` was valid and it was; it just
 * applied to the wrong element. Every consumer that wanted a width had
 * to discover this and wrap the component in a sizing `Box`.
 */
const GROUP_PROPS = ['w', 'width', 'maxW', 'maxWidth', 'minW', 'minWidth', 'flex'] as const

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { onClear, value, size = 'sm', ...rest },
  ref,
) {
  const hasValue = value !== undefined && value !== '' && value !== null

  const group: Record<string, unknown> = {}
  const field: Record<string, unknown> = { ...rest }
  for (const prop of GROUP_PROPS) {
    if (prop in field) {
      group[prop] = field[prop]
      delete field[prop]
    }
  }

  return (
    <InputGroup
      size={size}
      {...group}
      // `type="search"` makes Chrome and Safari draw a clear button
      // of their own, which lands beside this one doing the same
      // job — and which Firefox never draws at all. The kit's is the
      // one that is styled and the one that is there in every
      // browser, so the native one goes.
      sx={{
        'input::-webkit-search-cancel-button': {
          WebkitAppearance: 'none',
          appearance: 'none',
        },
      }}
    >
      <InputLeftElement pointerEvents="none" color="ink.faint" h="full" w="32px">
        <Search size={14} strokeWidth={2.2} />
      </InputLeftElement>
      <Input ref={ref} type="search" pl="32px" pr={onClear && hasValue ? '32px' : undefined} value={value} {...field} />
      {onClear && hasValue && (
        <InputRightElement h="full" w="32px">
          <Box
            as="button"
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            color="ink.muted"
            _hover={{ color: 'ink.subtle' }}
            cursor="pointer"
            display="grid"
            placeItems="center"
            w="full"
            h="full"
          >
            <X size={14} strokeWidth={2.2} />
          </Box>
        </InputRightElement>
      )}
    </InputGroup>
  )
})
