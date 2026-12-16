'use client'

import { Box, type ColorMode } from '@chakra-ui/react'
import Image, { type ImageProps } from 'next/image'
import { ONLY_IN_DARK, ONLY_IN_LIGHT } from '@/lib/mode-styles'

const COLOR_MODES = [
  { mode: 'dark', sx: ONLY_IN_DARK },
  { mode: 'light', sx: ONLY_IN_LIGHT },
] as const

export interface ThemedImageProps extends Omit<ImageProps, 'src' | 'fill'> {
  /** Where the copy made for a mode is. */
  src: (mode: ColorMode) => string
}

/** A picture with a copy for each mode, filling its positioned parent. Both are on the page and the mode shows one, so
 *  the right one is there from the first paint; lazy, so the hidden one is never fetched. */
export function ThemedImage({ src, alt, ...rest }: ThemedImageProps) {
  return (
    <>
      {COLOR_MODES.map(({ mode, sx }) => (
        <Box key={mode} position="absolute" inset={0} sx={sx}>
          <Image src={src(mode)} alt={alt} fill {...rest} />
        </Box>
      ))}
    </>
  )
}
