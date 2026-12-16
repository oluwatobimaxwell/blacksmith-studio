import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/page-metadata'
import { Path } from '@/lib/paths'
import { BlogPageView } from '@/components/blog/blog-page-view'
import { postSummaries } from '@/lib/post-summaries'

export const metadata: Metadata = pageMetadata({
  title: 'Blog',
  description: 'How Blacksmith Studio works, why it is built the way it is, and how to run it.',
  path: Path.Blog,
})

export default function BlogPage() {
  return <BlogPageView posts={postSummaries()} />
}
