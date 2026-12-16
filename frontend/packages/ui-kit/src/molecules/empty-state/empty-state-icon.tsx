import { Box, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

export interface EmptyStateIconProps extends Omit<BoxProps, 'children'> {
  /** A plain icon, such as one from lucide. The tile sets its size. */
  children: ReactNode
  /** `lg` for an empty state; `sm` marks a card or a figure. */
  size?: 'sm' | 'lg'
}

const SIZES = {
  sm: { box: '32px', radius: 'md', icon: '16px', stroke: 1.75 },
  lg: { box: '64px', radius: 'full', icon: '28px', stroke: 1.5 },
}

/**
 * The picture on an empty state: one icon, large, on a soft round tile.
 * The tile sizes whatever icon it holds, so every empty state in the
 * product carries the same weight.
 */
export function EmptyStateIcon({ children, size = 'lg', ...rest }: EmptyStateIconProps) {
  const s = SIZES[size]
  return (
    <Box
      w={s.box}
      h={s.box}
      borderRadius={s.radius}
      bg="brand.soft"
      color="brand"
      display="grid"
      placeItems="center"
      flexShrink={0}
      sx={{ '& svg': { width: s.icon, height: s.icon, strokeWidth: s.stroke } }}
      aria-hidden
      {...rest}
    >
      {children}
    </Box>
  )
}
