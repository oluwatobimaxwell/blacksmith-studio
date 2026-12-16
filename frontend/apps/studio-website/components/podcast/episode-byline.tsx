'use client'

import type { StackProps } from '@chakra-ui/react'
import { Byline } from '@/components/shared'
import type { Episode } from '@/data/podcast/episode'
import { formatPostDate } from '@/lib/post-date'

/** An episode's number, then when it came out. */
export function EpisodeByline({ episode, ...rest }: { episode: Episode } & StackProps) {
  return <Byline kicker={`Episode ${episode.number}`} facts={[formatPostDate(episode.date)]} {...rest} />
}
