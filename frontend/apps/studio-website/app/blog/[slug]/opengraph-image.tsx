import { POSTS, postBySlug } from '@/data/blog/posts'
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'A post on the Blacksmith Studio blog'

export function generateStaticParams() {
  return POSTS.map((post) => ({ slug: post.slug }))
}

/** A post's preview: its category over its title, on its cover's wallpaper. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug)
  if (!post) throw new Error('No post for this address')
  return ogImage({ eyebrow: post.category, title: post.title, wallpaper: post.wallpaper })
}
