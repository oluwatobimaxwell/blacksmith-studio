import { forwardRef, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export type LabelChipSize = 'sm' | 'md'

export interface LabelChipProps extends Omit<FlexProps, 'children'> {
  /** Leading visual — status dot, icon, avatar, etc. */
  leading?: ReactNode
  /** Trailing visual — chevron, badge, check mark. */
  trailing?: ReactNode
  /** When true, render in a quieter "read-only" state with no
   *  hover tint and a dimmed colour. */
  isMuted?: boolean
  size?: LabelChipSize
  children?: ReactNode
}

const SIZES: Record<LabelChipSize, { h: string; px: string; fontSize: string }> = {
  sm: { h: '24px', px: 'xs', fontSize: '12.5px' },
  md: { h: '32px', px: 'sm', fontSize: '13px' },
}

/**
 * Inline label with optional leading/trailing visuals and a quiet
 * hover tint. Borderless by default so it sits naturally inside
 * property rows, value cells, and as triggers for menus/popovers.
 *
 * Pair with `ActionMenu`/`MenuButton` for editable property values
 * (the trigger wrapper supplies button semantics).
 */
export const LabelChip = forwardRef<HTMLDivElement, LabelChipProps>(function LabelChip(
  { leading, trailing, isMuted = false, size = 'sm', children, ...rest },
  ref,
) {
  const dims = SIZES[size]
  return (
    <Flex
      ref={ref}
      align="center"
      gap="xs"
      mx="-xs"
      borderRadius="sm"
      color="ink"
      fontWeight={500}
      lineHeight="1"
      cursor={isMuted ? 'default' : 'pointer'}
      opacity={isMuted ? 0.6 : 1}
      transition="background-color 0.12s ease"
      _hover={isMuted ? undefined : { bg: 'surface.subtle' }}
      _focusVisible={quietFocusRing}
      {...dims}
      {...rest}
    >
      {leading != null && (
        <Box display="inline-flex" alignItems="center" flexShrink={0}>
          {leading}
        </Box>
      )}
      {children != null && (
        <Box as="span" minW={0} color="inherit">
          {children}
        </Box>
      )}
      {trailing != null && (
        <Box display="inline-flex" alignItems="center" flexShrink={0}>
          {trailing}
        </Box>
      )}
    </Flex>
  )
})
