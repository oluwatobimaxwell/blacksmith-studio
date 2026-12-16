'use client'

import type { BoxProps } from '@chakra-ui/react'
import type { FeaturePicture } from '@/data/media/feature-picture'
import { MediaWindow } from './media-window'
import { WallpaperFrame } from './wallpaper-frame'

export interface MediaFrameProps extends BoxProps {
  picture: FeaturePicture
  /** The app window's title. */
  title: string
}

/** A picture of the studio: an app window set into a wallpaper and cut off by its foot. */
export function MediaFrame({ picture, title, ...rest }: MediaFrameProps) {
  const { media, wallpaper } = picture
  return (
    <WallpaperFrame wallpaper={wallpaper} sx={{ aspectRatio: { base: '1 / 1', md: '16 / 10' } }} {...rest}>
      <MediaWindow
        media={media}
        title={title}
        position="absolute"
        top={{ base: '8%', md: '10%' }}
        left={{ base: '5%', md: '7%' }}
        right={{ base: '5%', md: '7%' }}
        bottom={0}
        borderBottomRadius={0}
      />
    </WallpaperFrame>
  )
}
