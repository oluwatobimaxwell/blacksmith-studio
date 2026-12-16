'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import type { Video } from '@/data/media/videos'
import { videoPosterSrc, videoSrc } from '@/lib/media-src'
import { AppWindow } from './app-window'
import { ThemedImage } from './themed-image'
import { ThemedVideo } from './themed-video'

export interface MediaVideoProps extends BoxProps {
  video: Video
  /** The app window's title, the part of the studio it shows. */
  title: string
  /** What it shows, for those who cannot see it. */
  label: string
}

/** An app window playing a recording of the studio in the site's mode, its first frame shown until it plays, its top left
 *  corner kept when the window is narrower. */
export function MediaVideo({ video, title, label, ...rest }: MediaVideoProps) {
  return (
    <AppWindow title={title} {...rest}>
      <Box position="relative" flex={1} minH={0}>
        <ThemedImage
          src={(mode) => videoPosterSrc(video, mode)}
          alt=""
          style={{ objectFit: 'cover', objectPosition: 'left top' }}
        />
        <ThemedVideo
          src={(mode) => videoSrc(video, mode)}
          label={label}
          position="absolute"
          inset={0}
          w="full"
          h="full"
          objectFit="cover"
          objectPosition="left top"
        />
      </Box>
    </AppWindow>
  )
}
