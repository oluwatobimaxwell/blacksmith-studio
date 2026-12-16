'use client'

import { FeaturedCoverCard } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { postPath } from '@/lib/paths'
import { PostByline } from './post-byline'
import { PostCover } from './post-cover'

/** The newest post, as a cover story. */
export function FeaturedPost({ post }: { post: PostSummary }) {
  return (
    <FeaturedCoverCard
      href={postPath(post.slug)}
      cover={<PostCover post={post} isLarge />}
      byline={<PostByline post={post} flexWrap="wrap" />}
      title={post.title}
      summary={post.summary}
      action="Read the article"
    />
  )
}
