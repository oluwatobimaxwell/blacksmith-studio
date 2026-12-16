'use client'

import { HStack, VStack } from '@chakra-ui/react'
import { AudioControls, Kicker } from '@/components/shared'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { STICKY_TOP } from '@/lib/layout'
import { EpisodeLink } from './episode-link'
import { PostThumb } from '@/components/blog/post-thumb'
import type { usePlaylist } from './hooks/use-playlist'

interface Props {
  episode: EpisodeSummary
  player: ReturnType<typeof usePlaylist>['player']
}

/** The episode loaded on the playlist, held at the top while the list scrolls: its cover, its name and its controls. */
export function NowPlaying({ episode, player }: Props) {
  return (
    <HStack
      bg="surface.frost"
      backdropFilter="blur(16px)"
      borderWidth="1px"
      borderColor="border"
      boxShadow="0 10px 30px rgba(0,0,0,0.12)"
      position="sticky"
      top={STICKY_TOP}
      zIndex={2}
      spacing={{ base: 'md', md: 'lg' }}
      p={{ base: 'md', md: 'lg' }}
      borderRadius="20px"
    >
      <PostThumb post={episode.post} size="72px" />
      <VStack flex={1} minW={0} align="stretch" spacing="xs">
        <Kicker fontSize="11.5px" color="ink.faint">
          {player.isPlaying ? 'Now playing' : 'Up next'} · Episode {episode.number}
        </Kicker>
        <EpisodeLink episode={episode} fontSize={{ base: '16px', md: '18px' }} noOfLines={1} alignSelf="flex-start" />
        <AudioControls mt="xs" player={player} label={`episode ${episode.number}`} />
      </VStack>
    </HStack>
  )
}
