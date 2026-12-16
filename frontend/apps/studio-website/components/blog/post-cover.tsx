'use client'

import { Box, Center } from '@chakra-ui/react'
import { WallpaperFrame } from '@/components/shared'
import type { Post } from '@/data/blog/post'
import { COVER_DOTS_STYLE } from '@/lib/backdrops'
import { GLASS_PROPS } from '@/lib/glass'
import { POST_MARK_ICON } from '@/lib/post-mark-icon'

interface Props {
  post: Post
  /** The featured post's cover: wider, with a larger mark. */
  isLarge?: boolean
}

/** A post's cover, drawn rather than kept: its wallpaper, a fine dot grid, and its mark on a frosted tile. It lifts a
 *  little while its card is pointed at. */
export function PostCover({ post, isLarge = false }: Props) {
  const Icon = POST_MARK_ICON[post.mark]
  return (
    <WallpaperFrame
      wallpaper={post.wallpaper}
      borderRadius={isLarge ? '20px' : '16px'}
      sx={{ aspectRatio: isLarge ? { base: '16 / 10', md: '2 / 1' } : '16 / 10' }}
      transition="transform 400ms cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 400ms ease"
      _groupHover={{
        transform: 'translateY(-3px)',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.1), 0 40px 80px -30px rgba(0,0,0,0.9)',
      }}
    >
      <Box position="absolute" inset={0} style={COVER_DOTS_STYLE} aria-hidden />
      <Center position="absolute" inset={0} aria-hidden>
        <Center
          {...GLASS_PROPS}
          boxSize={isLarge ? { base: '76px', md: '104px' } : '64px'}
          borderRadius={isLarge ? '26px' : '18px'}
          transition="transform 400ms cubic-bezier(0.2, 0.8, 0.2, 1)"
          _groupHover={{ transform: 'scale(1.06)' }}
        >
          <Icon size={isLarge ? 40 : 26} strokeWidth={1.5} />
        </Center>
      </Center>
    </WallpaperFrame>
  )
}
