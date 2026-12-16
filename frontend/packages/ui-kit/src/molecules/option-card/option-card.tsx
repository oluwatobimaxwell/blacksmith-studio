import { Box, HStack, VStack, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Heading } from '../../atoms/heading'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'

export interface OptionCardProps extends Omit<BoxProps, 'title' | 'onClick'> {
  icon?: ReactNode
  /** `tinted` sets the icon on the accent's soft tile in the accent's colour; `plain` shows it as it is, for a mark
   *  that brings its own colours, such as a company's logo. */
  iconVariant?: 'tinted' | 'plain'
  title: ReactNode
  description?: ReactNode
  badge?: ReactNode
  isSelected?: boolean
  /** Marks the option a reader should take when they have no reason to
   *  prefer the other. Draws a label and lifts the border, so the
   *  recommendation is visible rather than merely declared — it was
   *  accepted and dropped into `...rest` before, which spread it onto
   *  the DOM node and showed nothing. */
  isRecommended?: boolean
  /** Shown but not to be picked yet, such as an option still to come: dimmed, and clicking it does nothing. */
  isDisabled?: boolean
  onClick?: () => void
}

export function OptionCard({
  icon,
  iconVariant = 'tinted',
  title,
  description,
  badge,
  isSelected = false,
  isRecommended = false,
  isDisabled = false,
  onClick: givenOnClick,
  ...rest
}: OptionCardProps) {
  const onClick = isDisabled ? undefined : givenOnClick
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!onClick) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick()
    }
  }

  return (
    <Surface
      as="div"
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      aria-pressed={onClick ? isSelected : undefined}
      aria-disabled={isDisabled || undefined}
      opacity={isDisabled ? 0.55 : undefined}
      borderWidth="1.5px"
      borderColor={isSelected || isRecommended ? 'brand' : undefined}
      borderRadius="md"
      p="lg"
      cursor={isDisabled ? 'not-allowed' : onClick ? 'pointer' : 'default'}
      transition="all 0.15s ease"
      boxShadow={isSelected ? 'ring' : undefined}
      _hover={
        onClick
          ? {
              borderColor: isSelected || isRecommended ? 'brand' : 'ink.faint',
              transform: 'translateY(-1px)',
            }
          : undefined
      }
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'brand',
        outlineOffset: '2px',
      }}
      {...rest}
    >
      <VStack align="flex-start" spacing="md">
        {(icon || badge || isRecommended) && (
          <HStack justify="space-between" w="full" align="flex-start">
            {icon && iconVariant === 'plain' && icon}
            {icon && iconVariant === 'tinted' && (
              <Box color="brand" bg="brand.soft" borderRadius="sm" p="sm" display="grid" placeItems="center">
                {icon}
              </Box>
            )}
            {badge ? (
              <Box flexShrink={0}>{badge}</Box>
            ) : (
              isRecommended && (
                <Text variant="eyebrow" color="accent.text" flexShrink={0} pt="xs">
                  Recommended
                </Text>
              )
            )}
          </HStack>
        )}
        <VStack align="flex-start" spacing="xs">
          <Heading size="sm">{title}</Heading>
          {description && (
            <Text as="div" variant="muted" fontSize="sm" lineHeight="relaxed">
              {description}
            </Text>
          )}
        </VStack>
      </VStack>
    </Surface>
  )
}
