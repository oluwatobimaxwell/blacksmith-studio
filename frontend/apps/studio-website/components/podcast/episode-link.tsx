'use client'

import { Box, type BoxProps } from '@chakra-ui/react'
import NextLink from 'next/link'
import type { Episode } from '@/data/podcast/episode'
import { episodePath } from '@/lib/paths'

/** An episode's title, leading to its own page. */
export function EpisodeLink({ episode, ...rest }: { episode: Episode } & BoxProps) {
  return (
    <Box
      as={NextLink}
      href={episodePath(episode.slug)}
      fontWeight={500}
      letterSpacing="-0.01em"
      color="ink"
      _hover={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
      {...rest}
    >
      {episode.title}
    </Box>
  )
}
