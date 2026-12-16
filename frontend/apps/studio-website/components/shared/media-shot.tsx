'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import type { Shot } from '@/data/media/shots'
import { shotSrc } from '@/lib/media-src'
import { AppWindow } from './app-window'
import { ThemedImage } from './themed-image'

export interface MediaShotProps extends BoxProps {
  shot: Shot
  /** The app window's title, the part of the studio it shows. */
  title: string
  /** What it shows, for those who cannot see it. */
  alt: string
}

/** An app window holding a screenshot of the studio in the site's mode, its top left corner kept when the window is
 *  narrower. */
export function MediaShot({ shot, title, alt, ...rest }: MediaShotProps) {
  return (
    <AppWindow title={title} {...rest}>
      <Box position="relative" flex={1} minH={0}>
        <ThemedImage
          src={(mode) => shotSrc(shot, mode)}
          alt={alt}
          sizes="(min-width: 768px) 1100px, 100vw"
          style={{ objectFit: 'cover', objectPosition: 'left top' }}
        />
      </Box>
    </AppWindow>
  )
}
