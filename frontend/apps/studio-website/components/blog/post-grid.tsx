'use client'

import { SimpleGrid, type SimpleGridProps } from '@chakra-ui/react'
import type { PostSummary } from '@/data/blog/post'
import { PostCard } from './post-card'

/** Posts as cards, side by side on a wide screen. */
export function PostGrid({
  posts,
  columns = 2,
  ...rest
}: { posts: PostSummary[]; columns?: number } & Omit<SimpleGridProps, 'columns'>) {
  return (
    <SimpleGrid as="ul" columns={{ base: 1, md: columns }} spacingX="lg" spacingY="xxl" {...rest}>
      {posts.map((post) => (
        <PostCard key={post.slug} post={post} />
      ))}
    </SimpleGrid>
  )
}
