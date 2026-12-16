import { EPISODES, episodeBySlug } from '@/data/podcast/episodes'
import { postBySlug } from '@/data/blog/posts'
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from '@/lib/og-image'

export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE
export const dynamic = 'force-static'
export const alt = 'An episode of the Blacksmith Studio podcast'

export function generateStaticParams() {
  return EPISODES.map((episode) => ({ slug: episode.slug }))
}

/** An episode's preview: its number over its title, on its post's wallpaper. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const episode = episodeBySlug((await params).slug)
  const post = episode && postBySlug(episode.postSlug)
  if (!episode || !post) throw new Error('No episode for this address')
  return ogImage({ eyebrow: `Podcast · Episode ${episode.number}`, title: episode.title, wallpaper: post.wallpaper })
}
