import { Box, HStack, VStack, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Heading } from '../../atoms/heading'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'

export interface FeatureCardFeature {
  icon?: ReactNode
  label: ReactNode
}

export interface FeatureCardProps extends Omit<BoxProps, 'title' | 'onClick'> {
  /** Top-left icon — sits inside an accent-tinted tile. */
  icon?: ReactNode
  /** Card title (heading-weight). */
  title: ReactNode
  /** Single-line subtitle below the title. */
  subtitle?: ReactNode
  /** Feature list rendered below a divider. */
  features?: FeatureCardFeature[]
  /** Selected state — adds accent border, ring, and check indicator. */
  isSelected?: boolean
  onClick?: () => void
}

/**
 * Comparison/feature card. Header (icon · title · subtitle) on top, divider,
 * then a small feature list. Pairs with `OptionCard` — use FeatureCard when
 * each option needs to show what it includes; OptionCard for tighter choices.
 */
export function FeatureCard({
  icon,
  title,
  subtitle,
  features,
  isSelected = false,
  onClick,
  ...rest
}: FeatureCardProps) {
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!onClick) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick()
    }
  }

  return (
    <Surface
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      aria-pressed={onClick ? isSelected : undefined}
      borderWidth="1.5px"
      borderColor={isSelected ? 'brand' : undefined}
      borderRadius="md"
      p={0}
      cursor={onClick ? 'pointer' : 'default'}
      transition="all 0.15s ease"
      boxShadow={isSelected ? 'ring' : undefined}
      _hover={
        onClick
          ? {
              borderColor: isSelected ? 'brand' : 'ink.faint',
              transform: 'translateY(-1px)',
            }
          : undefined
      }
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'brand',
        outlineOffset: '2px',
      }}
      overflow="hidden"
      position="relative"
      {...rest}
    >
      {/* Selection indicator: an empty ring says the card can be picked, the check says it is. */}
      {onClick && (
        <Box
          position="absolute"
          top="md"
          right="md"
          w="20px"
          h="20px"
          borderRadius="full"
          borderWidth={isSelected ? 0 : '1.5px'}
          borderColor="ink.faint"
          bg={isSelected ? 'brand' : undefined}
          color="brand.contrast"
          display="grid"
          placeItems="center"
          flexShrink={0}
          aria-hidden
        >
          {isSelected && <Check size={12} strokeWidth={3} />}
        </Box>
      )}

      {/* Header */}
      <HStack px="lg" pt="lg" pb="md" spacing="md" align="flex-start">
        {icon && (
          <Box color="brand" bg="brand.soft" borderRadius="sm" p="sm" display="grid" placeItems="center" flexShrink={0}>
            {icon}
          </Box>
        )}
        <VStack align="flex-start" spacing="2px" flex={1} minW={0} pr={onClick ? '24px' : '0'}>
          <Heading size="sm" lineHeight="snug">
            {title}
          </Heading>
          {subtitle && (
            <Text variant="muted" fontSize="xs" lineHeight="relaxed">
              {subtitle}
            </Text>
          )}
        </VStack>
      </HStack>

      {/* Features */}
      {features && features.length > 0 && (
        <VStack align="stretch" spacing="sm" px="lg" pt="md" pb="lg" borderTop="1px solid" borderColor="border.subtle">
          {features.map((f, i) => (
            <HStack key={i} spacing="sm" align="center">
              {f.icon && (
                <Box color="ink.faint" flexShrink={0} display="flex">
                  {f.icon}
                </Box>
              )}
              <Text fontSize="xs" color="ink.subtle" lineHeight="snug">
                {f.label}
              </Text>
            </HStack>
          ))}
        </VStack>
      )}
    </Surface>
  )
}
