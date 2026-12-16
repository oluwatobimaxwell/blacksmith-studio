import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/blog/article-view'
import { POSTS, postBySlug } from '@/data/blog/posts'
import { pageMetadata } from '@/lib/page-metadata'
import { postPath } from '@/lib/paths'
import { readPostBody } from '@/lib/post-body'
import { postSummaries, postSummary } from '@/lib/post-summaries'

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = postBySlug((await params).slug)
  return post
    ? pageMetadata({
        title: post.title,
        description: post.summary,
        path: postPath(post.slug),
        publishedTime: post.date,
        unlisted: post.isUnlisted,
      })
    : {}
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params
  const post = postBySlug(slug)
  if (!post) notFound()
  return (
    <ArticleView
      post={postSummary(post)}
      markdown={readPostBody(slug)}
      more={postSummaries().filter((other) => other.slug !== slug)}
    />
  )
}
