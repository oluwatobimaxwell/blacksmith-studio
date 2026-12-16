'use client'

import { Box, Stack } from '@chakra-ui/react'
import { Divider, Heading, Text } from '@ui-kit/atoms'
import { HeroPanel } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { ArticleListen } from './article-listen'
import { PostAuthor } from './post-author'
import { PostByline } from './post-byline'
import { PostThumb } from './post-thumb'

/** The top of a post: on its wallpaper, its mark, byline, title and summary, then who wrote it beside the post read
 *  aloud, once it is recorded. */
export function PostHero({ post }: { post: PostSummary }) {
  return (
    <HeroPanel wallpaper={post.wallpaper} spacing={{ base: 'lg', md: 'xl' }}>
      <Box>
        <Box borderRadius="14px" boxShadow="0 20px 40px -16px rgba(0,0,0,0.6)" display="inline-block">
          <PostThumb post={post} size="56px" />
        </Box>
        <PostByline post={post} mt={{ base: 'lg', md: 'xl' }} flexWrap="wrap" color="whiteAlpha.700" />
        <Heading
          as="h1"
          mt="sm"
          color="white"
          fontSize={{ base: '32px', md: '48px' }}
          fontWeight={500}
          letterSpacing="-0.045em"
          lineHeight="1.06"
          sx={{ textWrap: 'balance' }}
        >
          {post.title}
        </Heading>
        <Text mt="md" maxW="600px" fontSize={{ base: '16px', md: '18px' }} lineHeight="1.6" color="whiteAlpha.800">
          {post.summary}
        </Text>
      </Box>
      <Divider borderColor="whiteAlpha.200" />
      <Stack
        direction={{ base: 'column', md: 'row' }}
        spacing={{ base: 'lg', md: 'xxl' }}
        align={{ base: 'stretch', md: 'center' }}
      >
        <PostAuthor flexShrink={0} />
        {post.hasAudio && <ArticleListen post={post} flex={1} />}
      </Stack>
    </HeroPanel>
  )
}
