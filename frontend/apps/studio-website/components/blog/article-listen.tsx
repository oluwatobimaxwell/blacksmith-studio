'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import { AudioControls, useAudioPlayer } from '@/components/shared'
import type { Post } from '@/data/blog/post'
import { listenAudioSrc } from '@/lib/audio-src'

/** The post read aloud, in a slim pill of glass. */
export function ArticleListen({ post, ...rest }: { post: Post } & BoxProps) {
  const player = useAudioPlayer()
  return (
    <Box
      borderRadius="full"
      p="5px"
      pr="sm"
      bg="wash.strong"
      borderWidth="1px"
      borderColor="wash.stronger"
      backdropFilter="blur(12px)"
      {...rest}
    >
      <audio src={listenAudioSrc(post.slug)} {...player.audioProps} />
      <AudioControls player={player} label="this post, read aloud" />
    </Box>
  )
}
