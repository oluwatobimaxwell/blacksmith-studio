'use client'

import { Box } from '@chakra-ui/react'
import { BookOpen } from 'lucide-react'
import { ClosingSection } from '@/components/home'
import { PageIntro } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { Wallpaper } from '@/lib/backdrops'
import { CategoryFilter } from './category-filter'
import { FeaturedPost } from './featured-post'
import { usePostFilter } from './hooks/use-post-filter'
import { PostGrid } from './post-grid'

/** The blog: its entry and the categories, the newest post as a cover story, then the rest as cards. */
export function BlogPageView({ posts }: { posts: PostSummary[] }) {
  const filter = usePostFilter(posts)
  const [featured, ...rest] = filter.shown
  return (
    <>
      <PageIntro
        title="Notes from the studio."
        lede="How Blacksmith Studio works, why it is built the way it is, and how to run it."
        eyebrow={{ icon: BookOpen, text: 'Blog' }}
        wallpaper={Wallpaper.Violet}
        hasActions={false}
      >
        <CategoryFilter categories={filter.categories} category={filter.category} onSelect={filter.select} />
        <Box mt={{ base: 'xl', md: 'xxl' }}>
          {featured && <FeaturedPost post={featured} />}
          {rest.length > 0 && <PostGrid posts={rest} mt={{ base: 'xxl', md: '72px' }} />}
        </Box>
      </PageIntro>
      <ClosingSection />
    </>
  )
}
