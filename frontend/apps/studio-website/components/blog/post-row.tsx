'use client'

import { ListRow } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { postPath } from '@/lib/paths'
import { PostThumb } from './post-thumb'

/** Another post, as one line leading to it. */
export function PostRow({ post }: { post: PostSummary }) {
  return (
    <ListRow
      href={postPath(post.slug)}
      thumb={<PostThumb post={post} />}
      meta={`${post.category} · ${post.minutes} min read`}
      title={post.title}
    />
  )
}
