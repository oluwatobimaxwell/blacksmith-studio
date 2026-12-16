'use client'

import { Box } from '@chakra-ui/react'
import { Mic } from 'lucide-react'
import { ClosingSection } from '@/components/home'
import { PageIntro } from '@/components/shared'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { Wallpaper } from '@/lib/backdrops'
import { Playlist } from './playlist'

/** The podcast: its entry, then every episode as a playlist, played right here. */
export function PodcastPageView({ episodes }: { episodes: EpisodeSummary[] }) {
  return (
    <>
      <PageIntro
        title="Talking through the studio."
        lede="Two hosts take one post at a time and talk through how Blacksmith Studio works, and why."
        eyebrow={{ icon: Mic, text: 'Podcast' }}
        wallpaper={Wallpaper.Ember}
        hasActions={false}
      >
        <Box mt={{ base: 'lg', md: 'xl' }} textAlign="left">
          <Playlist episodes={episodes} />
        </Box>
      </PageIntro>
      <ClosingSection />
    </>
  )
}
