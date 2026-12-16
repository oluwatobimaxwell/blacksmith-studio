'use client'

import { Center, HStack, VStack } from '@chakra-ui/react'
import { IconButton, Text } from '@ui-kit/atoms'
import { ChevronRight, Pause, Play } from 'lucide-react'
import NextLink from 'next/link'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { formatPostDate } from '@/lib/post-date'
import { episodePath } from '@/lib/paths'
import { EpisodeLink } from './episode-link'
import { PostThumb } from '@/components/blog/post-thumb'

interface Props {
  episode: EpisodeSummary
  isCurrent: boolean
  isPlaying: boolean
  onPlay: () => void
}

/** One episode in the playlist: play it here, or open its page. The one loaded is lit. */
export function PlaylistRow({ episode, isCurrent, isPlaying, onPlay }: Props) {
  const Icon = isCurrent && isPlaying ? Pause : Play
  return (
    <HStack
      as="li"
      listStyleType="none"
      spacing={{ base: 'sm', md: 'md' }}
      p={{ base: 'sm', md: 'md' }}
      borderRadius="16px"
      bg={isCurrent ? 'wash.strong' : undefined}
      transition="background 160ms ease"
      _hover={{ bg: isCurrent ? 'wash.strong' : 'wash' }}
    >
      <Center w="36px" flexShrink={0}>
        <IconButton
          aria-label={`${isCurrent && isPlaying ? 'Pause' : 'Play'} episode ${episode.number}`}
          icon={<Icon size={14} fill="currentColor" aria-hidden />}
          variant={isCurrent ? 'primary' : 'subtle'}
          size="sm"
          borderRadius="full"
          onClick={onPlay}
        />
      </Center>
      <PostThumb post={episode.post} />
      <VStack flex={1} minW={0} align="stretch" spacing="2px">
        <Text fontSize="12px" color="ink.faint">
          Episode {episode.number} · {formatPostDate(episode.date)}
        </Text>
        <EpisodeLink episode={episode} fontSize={{ base: '15px', md: '16.5px' }} alignSelf="flex-start" />
        <Text
          fontSize="14px"
          lineHeight="1.55"
          color="ink.muted"
          noOfLines={2}
          display={{ base: 'none', md: '-webkit-box' }}
        >
          {episode.summary}
        </Text>
      </VStack>
      <IconButton
        as={NextLink}
        href={episodePath(episode.slug)}
        aria-label={`Open episode ${episode.number}`}
        icon={<ChevronRight size={18} aria-hidden />}
        variant="subtle"
        size="sm"
        flexShrink={0}
      />
    </HStack>
  )
}
