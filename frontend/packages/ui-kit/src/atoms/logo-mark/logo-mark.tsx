import { Box, useColorMode, type BoxProps } from '@chakra-ui/react'
import { useId } from 'react'
import { LOGO_MARK_SIZES, type LogoMarkSize } from './logo-mark-sizes'

export type LogoMarkVariant = 'solid' | 'gradient' | 'mono'

// Canonical mark geometry — sourced from ui-kit/brand/svg/mark-*.svg.
// Do not redraw. If geometry needs to change, update the brand package first.
const MARK_PATH =
  'M20 14 H80 Q86 14 86 20 V80 Q86 86 80 86 H20 Q14 86 14 80 V20 Q14 14 20 14 Z M50 32 L72 54 L72 68 L58 68 L36 46 L36 32 Z'

const GRADIENT_LIGHT = { from: '#2373c0', to: '#083260' }
const GRADIENT_DARK = { from: '#4e8fd4', to: '#1058a7' }

export interface LogoMarkProps extends Omit<BoxProps, 'as'> {
  size?: LogoMarkSize
  variant?: LogoMarkVariant
}

export function LogoMark({ size = 'md', variant = 'solid', ...rest }: LogoMarkProps) {
  const boxSize = rest.boxSize ?? LOGO_MARK_SIZES[size]
  const gradientId = useId()
  const { colorMode } = useColorMode()

  let fill: string
  let defs: React.ReactNode = null

  if (variant === 'gradient') {
    const stops = colorMode === 'dark' ? GRADIENT_DARK : GRADIENT_LIGHT
    fill = `url(#${gradientId})`
    defs = (
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={stops.from} />
          <stop offset="100%" stopColor={stops.to} />
        </linearGradient>
      </defs>
    )
  } else if (variant === 'mono') {
    fill = 'currentColor'
  } else {
    fill = 'currentColor'
  }

  const colorProp = variant === 'solid' ? 'accent' : variant === 'mono' ? 'ink' : undefined

  return (
    <Box
      as="svg"
      viewBox="0 0 100 100"
      boxSize={boxSize}
      flexShrink={0}
      role="img"
      aria-label="Blacksmith"
      color={colorProp}
      {...rest}
    >
      <title>Blacksmith</title>
      {defs}
      <path d={MARK_PATH} fill={fill} fillRule="evenodd" />
    </Box>
  )
}
