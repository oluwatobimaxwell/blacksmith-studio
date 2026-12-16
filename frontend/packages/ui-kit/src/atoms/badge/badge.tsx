import { Badge as ChakraBadge, type BadgeProps as ChakraBadgeProps } from '@chakra-ui/react'
import { forwardRef } from 'react'

export type BadgeIntent = 'primary' | 'success' | 'warning' | 'danger' | 'neutral'

/** The scale defined in `theme/components/badge.ts`. Narrowed from
 *  Chakra's open `string` so a size with no style behind it is a
 *  compile error rather than a badge that silently ignores it — which
 *  is exactly how `size` went unnoticed as a no-op. */
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg'

export interface BadgeProps extends Omit<ChakraBadgeProps, 'variant' | 'colorScheme' | 'size'> {
  intent?: BadgeIntent
  size?: BadgeSize
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ intent = 'neutral', ...rest }, ref) {
  return <ChakraBadge ref={ref} variant={intent} {...rest} />
})
