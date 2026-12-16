import { Box, type BoxProps } from '@chakra-ui/react'
import { gradients } from '../../theme/gradients'

export interface AmbientBackgroundProps extends BoxProps {
  /** Tint multiplier (1 = stock). Lower for subtler surfaces. */
  intensity?: number
}

export function AmbientBackground({ intensity = 1, ...rest }: AmbientBackgroundProps) {
  return (
    <Box
      position="fixed"
      inset={0}
      pointerEvents="none"
      zIndex={-1}
      backgroundImage={gradients.ambient(intensity)}
      {...rest}
    />
  )
}
