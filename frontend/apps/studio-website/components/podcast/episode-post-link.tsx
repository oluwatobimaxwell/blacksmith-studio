'use client'

import { Center, HStack, VStack } from '@chakra-ui/react'
import NextLink from 'next/link'
import { Text } from '@ui-kit/atoms'
import { BookOpen } from 'lucide-react'
import { ReadMore } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { postPath } from '@/lib/paths'

/** The post an episode talks through, for anyone who would rather read it. */
export function EpisodePostLink({ post }: { post: PostSummary }) {
  return (
    <HStack
      as={NextLink}
      href={postPath(post.slug)}
      role="group"
      spacing="md"
      p={{ base: 'md', md: 'lg' }}
      borderRadius="18px"
      borderWidth="1px"
      borderColor="border.subtle"
      transition="background 160ms ease, border-color 160ms ease"
      _hover={{ bg: 'wash', borderColor: 'border.strong' }}
    >
      <Center boxSize="40px" flexShrink={0} borderRadius="12px" bg="wash.strong" color="ink" aria-hidden>
        <BookOpen size={18} />
      </Center>
      <VStack flex={1} minW={0} align="stretch" spacing="2px">
        <Text fontSize="12px" color="ink.faint">
          Rather read it? · {post.minutes} min read
        </Text>
        <Text fontSize="15.5px" fontWeight={500} color="ink" noOfLines={1}>
          {post.title}
        </Text>
      </VStack>
      <ReadMore display={{ base: 'none', md: 'flex' }} fontSize="14px" flexShrink={0}>
        Read the post
      </ReadMore>
    </HStack>
  )
}
