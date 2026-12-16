import type { MetadataRoute } from 'next'
import { EPISODES } from '@/data/podcast/episodes'
import { FEATURE_PAGES } from '@/data/features/pages'
import { LISTED_POSTS } from '@/data/blog/posts'
import { Path, episodePath, featurePagePath, postPath } from '@/lib/paths'
import { PODCAST_LISTED, SITE_URL } from '@/lib/site-meta'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...Object.values(Path).filter((path) => PODCAST_LISTED || path !== Path.Podcast),
    ...FEATURE_PAGES.map((page) => featurePagePath(page.slug)),
    ...LISTED_POSTS.map((post) => postPath(post.slug)),
    ...(PODCAST_LISTED ? EPISODES.map((episode) => episodePath(episode.slug)) : []),
  ]
  return paths.map((path) => ({ url: `${SITE_URL}${path === Path.Home ? '' : path}` }))
}
