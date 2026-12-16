'use client'

import { Box, VStack } from '@chakra-ui/react'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { episodeAudioSrc } from '@/lib/audio-src'
import { usePlaylist } from './hooks/use-playlist'
import { NowPlaying } from './now-playing'
import { PlaylistRow } from './playlist-row'

/** Every episode, playable where it is: the one loaded on top, the list below, each moving on to the next. */
export function Playlist({ episodes }: { episodes: EpisodeSummary[] }) {
  const playlist = usePlaylist(episodes)
  if (!playlist.current) return null
  return (
    <VStack align="stretch" spacing="lg">
      <audio src={episodeAudioSrc(playlist.current.slug)} {...playlist.player.audioProps} />
      <NowPlaying episode={playlist.current} player={playlist.player} />
      <Box as="ol" aria-label="Episodes">
        {episodes.map((episode, index) => (
          <PlaylistRow
            key={episode.slug}
            episode={episode}
            isCurrent={index === playlist.index}
            isPlaying={playlist.player.isPlaying}
            onPlay={() => playlist.select(index)}
          />
        ))}
      </Box>
    </VStack>
  )
}
