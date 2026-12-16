'use client'

import { Box, Center } from '@chakra-ui/react'
import { WallpaperFrame } from '@/components/shared'
import type { Post } from '@/data/blog/post'
import { COVER_DOTS_STYLE } from '@/lib/backdrops'
import { POST_MARK_ICON } from '@/lib/post-mark-icon'

interface Props {
  post: Post
  /** An episode page's cover art: large, with a fine dot grid behind its mark. */
  isLarge?: boolean
  size?: string
}

/** A post's cover, square and small, for a list or an episode's art: its wallpaper and mark. */
export function PostThumb({ post, isLarge = false, size = '56px' }: Props) {
  const Icon = POST_MARK_ICON[post.mark]
  return (
    <WallpaperFrame
      wallpaper={post.wallpaper}
      boxSize={isLarge ? { base: '132px', md: '208px' } : size}
      flexShrink={0}
      borderRadius={isLarge ? '22px' : '12px'}
    >
      {isLarge && <Box position="absolute" inset={0} style={COVER_DOTS_STYLE} aria-hidden />}
      <Center position="absolute" inset={0} aria-hidden>
        <Icon size={isLarge ? 56 : 20} strokeWidth={isLarge ? 1.25 : 1.5} />
      </Center>
    </WallpaperFrame>
  )
}
