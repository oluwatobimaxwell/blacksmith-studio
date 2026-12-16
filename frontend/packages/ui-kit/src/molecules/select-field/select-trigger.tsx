import { forwardRef, type ReactNode } from 'react'
import { Box, VisuallyHidden } from '@chakra-ui/react'
import { ChevronDown } from 'lucide-react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Text } from '../../atoms/text'

interface SelectTriggerProps extends Omit<FlexProps, 'children' | 'size'> {
  /** What is chosen, or the placeholder in its quieter colour. */
  label: string
  leading?: ReactNode
  isPlaceholder: boolean
  isInvalid: boolean
  isDisabled?: boolean
  size: 'sm' | 'md'
  /** The field's label, said before the choice by a screen reader: "Country, Nigeria". In the button's text rather
   *  than an `aria-label`, so finding the field by its label still finds the select underneath alone. */
  fieldLabel?: string
}

/** The face of a `SelectField`: the kit input's border, height, focus and error, the choice inside, and a chevron. */
export const SelectTrigger = forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { label, leading, isPlaceholder, isInvalid, isDisabled, size, fieldLabel, ...popover },
  ref,
) {
  return (
    <Flex
      ref={ref}
      as="button"
      type="button"
      aria-invalid={isInvalid || undefined}
      disabled={isDisabled}
      align="center"
      gap="sm"
      w="full"
      h={size === 'sm' ? '32px' : '40px'}
      px={size === 'sm' ? 'sm' : 'md'}
      bg="surface.paper"
      border="1px solid"
      borderColor={isInvalid ? 'danger' : 'border'}
      boxShadow={isInvalid ? '0 0 0 3px rgba(220, 38, 38, 0.18)' : undefined}
      borderRadius="md"
      textAlign="left"
      transition="border-color 0.15s ease, box-shadow 0.15s ease"
      _hover={isInvalid ? undefined : { borderColor: 'slate.300' }}
      _focusVisible={{ outline: 'none', borderColor: 'accent', boxShadow: 'focus' }}
      _disabled={{ opacity: 0.6, cursor: 'not-allowed' }}
      // The popover's own handlers and aria, which it hands its trigger.
      {...popover}
    >
      {fieldLabel && <VisuallyHidden>{fieldLabel}, </VisuallyHidden>}
      {leading && (
        <Box as="span" flexShrink={0} lineHeight={1}>
          {leading}
        </Box>
      )}
      <Text
        as="span"
        flex={1}
        minW={0}
        noOfLines={1}
        fontSize={size === 'sm' ? '13px' : '14px'}
        color={isPlaceholder ? 'ink.faint' : 'ink'}
      >
        {label}
      </Text>
      <Box as="span" color="ink.muted" flexShrink={0}>
        <ChevronDown size={14} aria-hidden />
      </Box>
    </Flex>
  )
})
