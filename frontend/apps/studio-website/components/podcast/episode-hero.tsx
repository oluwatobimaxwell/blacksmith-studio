'use client'

import { Box, Stack } from '@chakra-ui/react'
import { Heading, Text } from '@ui-kit/atoms'
import { PostThumb } from '@/components/blog/post-thumb'
import { AudioControls, HeroPanel, useAudioPlayer } from '@/components/shared'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { episodeAudioSrc } from '@/lib/audio-src'
import { EpisodeByline } from './episode-byline'

/** The top of an episode's page: its cover art beside its number, title and summary, and its player across the foot. */
export function EpisodeHero({ episode }: { episode: EpisodeSummary }) {
  const player = useAudioPlayer()
  return (
    <HeroPanel wallpaper={episode.post.wallpaper}>
      <Stack
        direction={{ base: 'column', md: 'row' }}
        spacing={{ base: 'lg', md: 'xl' }}
        align={{ base: 'flex-start', md: 'flex-end' }}
      >
        <Box borderRadius="22px" boxShadow="0 30px 60px -20px rgba(0,0,0,0.7)">
          <PostThumb post={episode.post} isLarge />
        </Box>
        <Box minW={0}>
          <EpisodeByline episode={episode} flexWrap="wrap" color="whiteAlpha.700" />
          <Heading
            as="h1"
            mt="sm"
            color="white"
            fontSize={{ base: '30px', md: '44px' }}
            fontWeight={500}
            letterSpacing="-0.04em"
            lineHeight="1.08"
            sx={{ textWrap: 'balance' }}
          >
            {episode.title}
          </Heading>
          <Text
            mt="md"
            maxW="560px"
            fontSize={{ base: '15.5px', md: '16.5px' }}
            lineHeight="1.6"
            color="whiteAlpha.800"
          >
            {episode.summary}
          </Text>
        </Box>
      </Stack>
      <audio src={episodeAudioSrc(episode.slug)} {...player.audioProps} />
      <AudioControls isLarge player={player} label={`episode ${episode.number}`} />
    </HeroPanel>
  )
}
