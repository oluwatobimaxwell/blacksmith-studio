'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { MediaFrame } from '@/components/shared'
import type { PostFigure } from '@/data/blog/post-figure'
import type { Wallpaper } from '@/lib/backdrops'

interface Props extends BoxProps {
  figure: PostFigure
  /** The post's own, so its pictures match its cover. */
  wallpaper: Wallpaper
}

/** A picture of the studio inside a post, on the post's wallpaper, with what to notice under it. */
export function PostFigureFrame({ figure, wallpaper, ...rest }: Props) {
  return (
    <Box as="figure" mx={{ base: 0, xl: '-60px' }} {...rest}>
      <MediaFrame picture={{ media: figure.media, wallpaper }} title={figure.title} />
      <Text
        as="figcaption"
        mt="sm"
        px={{ base: 0, xl: '60px' }}
        maxW="740px"
        fontSize="14px"
        lineHeight="1.6"
        color="ink.muted"
      >
        {figure.caption}
      </Text>
    </Box>
  )
}
