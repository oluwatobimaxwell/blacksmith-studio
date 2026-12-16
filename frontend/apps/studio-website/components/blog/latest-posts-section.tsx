'use client'

import { ArrowLink, PageSection, SectionHead } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { HomeSection, Path } from '@/lib/paths'
import { PostGrid } from './post-grid'

/** How many posts the home page shows. */
const SHOWN = 3

/** The newest posts on the home page, and the way to all of them. */
export function LatestPostsSection({ posts }: { posts: PostSummary[] }) {
  if (posts.length === 0) return null
  return (
    <PageSection id={HomeSection.Blog}>
      <SectionHead title="From the blog." mb={{ base: 'xl', md: 'xxl' }} />
      <PostGrid posts={posts.slice(0, SHOWN)} columns={SHOWN} spacingX="md" />
      <ArrowLink href={Path.Blog} mt="xl">
        All posts
      </ArrowLink>
    </PageSection>
  )
}
