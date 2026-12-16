import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { EpisodeView } from '@/components/podcast/episode-view'
import { EPISODES, episodeBySlug } from '@/data/podcast/episodes'
import { episodeSummaries } from '@/lib/episode-summaries'
import { pageMetadata } from '@/lib/page-metadata'
import { episodePath } from '@/lib/paths'
import { PODCAST_LISTED } from '@/lib/site-meta'

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return EPISODES.map((episode) => ({ slug: episode.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const episode = episodeBySlug((await params).slug)
  return episode
    ? pageMetadata({
        title: episode.title,
        description: episode.summary,
        path: episodePath(episode.slug),
        publishedTime: episode.date,
        unlisted: !PODCAST_LISTED,
      })
    : {}
}

export default async function EpisodePage({ params }: Props) {
  const { slug } = await params
  const episodes = episodeSummaries()
  const episode = episodes.find((summary) => summary.slug === slug)
  if (!episode) notFound()
  return <EpisodeView episode={episode} more={episodes.filter((other) => other.slug !== slug)} />
}
