'use client'

import { Box, type BoxProps, type ColorMode } from '@chakra-ui/react'
import { useModeOnceNear } from './hooks/use-mode-once-near'

export interface ThemedVideoProps extends Omit<BoxProps, 'src'> {
  /** Where the copy made for a mode is. */
  src: (mode: ColorMode) => string
  /** What it shows, for those who cannot see it. */
  label: string
}

/** A silent, looping recording with a copy for each mode, playing the one the page is shown in. It loads
 *  once it is nearly on the screen, and only that copy. */
export function ThemedVideo({ src, label, ...rest }: ThemedVideoProps) {
  const { ref, mode } = useModeOnceNear<HTMLVideoElement>()
  return (
    <Box
      ref={ref}
      as="video"
      src={mode ? src(mode) : undefined}
      aria-label={label}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      {...rest}
    />
  )
}
