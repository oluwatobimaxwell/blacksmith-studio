'use client'

import { CoverCard } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { postPath } from '@/lib/paths'
import { PostByline } from './post-byline'
import { PostCover } from './post-cover'

/** A post in a grid. */
export function PostCard({ post }: { post: PostSummary }) {
  return (
    <CoverCard
      href={postPath(post.slug)}
      cover={<PostCover post={post} />}
      byline={<PostByline post={post} isCompact />}
      title={post.title}
      summary={post.summary}
      action="Read the post"
    />
  )
}
