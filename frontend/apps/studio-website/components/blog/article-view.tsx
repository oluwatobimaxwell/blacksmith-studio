'use client'

import { Box } from '@chakra-ui/react'
import { ClosingSection } from '@/components/home'
import { ArrowLink, MoreList } from '@/components/shared'
import type { PostSummary } from '@/data/blog/post'
import { Path } from '@/lib/paths'
import { splitPostIntro } from '@/lib/split-post-intro'
import { ArticleAuthorCard } from './article-author-card'
import { ArticleSections } from './article-sections'
import { PostDiagramFrame } from './post-diagram-frame'
import { PostHero } from './post-hero'
import { PostTerms } from './post-terms'
import { PostRow } from './post-row'

interface Props {
  post: PostSummary
  markdown: string
  /** The other posts, offered after this one. */
  more: PostSummary[]
}

/** An article: its hero with the post read aloud, its opening, the diagram of what it explains, the rest of it with its pictures of the studio, the
 *  ideas it leans on to read about, and who wrote it, then the other posts and the signup. */
export function ArticleView({ post, markdown, more }: Props) {
  const { intro, rest } = splitPostIntro(markdown)
  return (
    <>
      <Box as="article" pt={{ base: 'xl', md: 'xxl' }} pb={{ base: 'xxl', md: 'xxxl' }}>
        <ArrowLink href={Path.Blog} isBack fontSize="14px" color="ink.muted" mb={{ base: 'lg', md: 'xl' }}>
          All posts
        </ArrowLink>
        <PostHero post={post} />
        <Box mt={{ base: 'xxl', md: '72px' }}>
          <ArticleSections markdown={intro} post={post} />
        </Box>
        <PostDiagramFrame
          diagram={post.diagram}
          wallpaper={post.wallpaper}
          caption={post.pattern}
          my={{ base: 'xl', md: 'xxl' }}
        />
        <ArticleSections markdown={rest} post={post} />
        <PostTerms terms={post.terms} mt={{ base: 'xxl', md: '72px' }} />
        <ArticleAuthorCard wallpaper={post.wallpaper} mt={{ base: 'xxl', md: '72px' }} />
        {more.length > 0 && (
          <MoreList title="More from the blog" mt={{ base: 'xxl', md: '72px' }} maxW="680px">
            {more.map((other) => (
              <PostRow post={other} key={other.slug} />
            ))}
          </MoreList>
        )}
      </Box>
      <ClosingSection />
    </>
  )
}
