'use client'

import { Box } from '@chakra-ui/react'
import { ArrowLink, MoreList } from '@/components/shared'
import { ClosingSection } from '@/components/home'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { Path } from '@/lib/paths'
import { EpisodeHero } from './episode-hero'
import { EpisodePostLink } from './episode-post-link'
import { EpisodeRow } from './episode-row'

interface Props {
  episode: EpisodeSummary
  /** The other episodes, offered after this one. */
  more: EpisodeSummary[]
}

/** An episode: its hero with the player, the post it talks through, then the other episodes and the signup. */
export function EpisodeView({ episode, more }: Props) {
  return (
    <>
      <Box as="article" pt={{ base: 'xl', md: 'xxl' }} pb={{ base: 'xxl', md: 'xxxl' }}>
        <ArrowLink href={Path.Podcast} isBack fontSize="14px" color="ink.muted" mb={{ base: 'lg', md: 'xl' }}>
          All episodes
        </ArrowLink>
        <EpisodeHero episode={episode} />
        <Box mt={{ base: 'lg', md: 'xl' }}>
          <EpisodePostLink post={episode.post} />
        </Box>
        {more.length > 0 && (
          <MoreList title="More episodes" mt={{ base: 'xxl', md: '72px' }}>
            {more.map((other) => (
              <EpisodeRow episode={other} key={other.slug} />
            ))}
          </MoreList>
        )}
      </Box>
      <ClosingSection />
    </>
  )
}
