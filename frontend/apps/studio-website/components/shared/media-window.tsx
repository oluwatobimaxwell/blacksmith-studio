'use client'

import type { BoxProps } from '@chakra-ui/react'
import type { FeatureMedia } from '@/data/media/feature-media'
import { MediaPlaceholder } from './media-placeholder'
import { MediaShot } from './media-shot'
import { MediaVideo } from './media-video'

export interface MediaWindowProps extends BoxProps {
  media: FeatureMedia
  /** The app window's title, the part of the studio it shows. */
  title: string
}

/** A feature's picture as an app window: its recording or its screenshot once made, its placeholder until then. */
export function MediaWindow({ media, title, ...rest }: MediaWindowProps) {
  if (media.video) return <MediaVideo video={media.video} title={title} label={media.shows} {...rest} />
  if (media.shot) return <MediaShot shot={media.shot} title={title} alt={media.shows} {...rest} />
  return <MediaPlaceholder media={media} title={title} {...rest} />
}
