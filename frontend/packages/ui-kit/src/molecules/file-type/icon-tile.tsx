import type { LucideIcon } from 'lucide-react'
import { Flex, type FlexProps } from '@chakra-ui/react'
import { tokenAt } from '../../theme/utils/token-var'

const SIZES = {
  xs: { box: '20px', icon: 12 },
  sm: { box: '32px', icon: 15 },
  md: { box: '40px', icon: 18 },
  lg: { box: '64px', icon: 28 },
} as const

export type IconTileSize = keyof typeof SIZES

export interface IconTileProps extends Omit<FlexProps, 'children' | 'color'> {
  icon: LucideIcon
  /** The colour token the glyph is drawn in, and the tile tinted with. Unset, a quiet tile in muted ink. */
  color?: string
  size?: IconTileSize
}

/** A glyph on a small rounded tile: tinted in its colour when it has one, quiet when it does not. */
export function IconTile({ icon: Icon, color, size = 'md', ...rest }: IconTileProps) {
  const dims = SIZES[size]
  return (
    <Flex
      align="center"
      justify="center"
      boxSize={dims.box}
      flexShrink={0}
      borderRadius="md"
      bg={color ? tokenAt(color, 14) : 'surface.subtle'}
      color={color ?? 'ink.muted'}
      aria-hidden
      {...rest}
    >
      <Icon size={dims.icon} />
    </Flex>
  )
}
