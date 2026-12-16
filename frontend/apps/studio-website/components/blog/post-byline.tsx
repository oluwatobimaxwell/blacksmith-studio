'use client'

import type { StackProps } from '@chakra-ui/react'
import { Byline } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { formatPostDate } from '@/lib/post-date'

interface Props extends StackProps {
  post: PostSummary
  /** Leaves the date out, for a card too narrow to hold it on one line. */
  isCompact?: boolean
}

/** A post's category, then when it was published and how long it takes to read. */
export function PostByline({ post, isCompact = false, ...rest }: Props) {
  const facts = isCompact ? [`${post.minutes} min read`] : [formatPostDate(post.date), `${post.minutes} min read`]
  return <Byline kicker={post.category} facts={facts} {...rest} />
}
