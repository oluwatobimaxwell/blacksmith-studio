'use client'

import { useState } from 'react'
import type { PostCategory, PostSummary } from '@/data/blog/post'

/** The blog narrowed to one category, or every post; and the categories the posts are in, in the order first met. */
export function usePostFilter(posts: PostSummary[]) {
  const [category, setCategory] = useState<PostCategory | null>(null)
  const categories = [...new Set(posts.map((post) => post.category))]
  return {
    category,
    categories,
    select: setCategory,
    shown: category ? posts.filter((post) => post.category === category) : posts,
  }
}
