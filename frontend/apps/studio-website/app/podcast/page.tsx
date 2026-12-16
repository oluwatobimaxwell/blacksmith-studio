import type { Metadata } from 'next'
import { PodcastPageView } from '@/components/podcast/podcast-page-view'
import { episodeSummaries } from '@/lib/episode-summaries'
import { pageMetadata } from '@/lib/page-metadata'
import { Path } from '@/lib/paths'
import { PODCAST_LISTED } from '@/lib/site-meta'

export const metadata: Metadata = pageMetadata({
  title: 'Podcast',
  description: 'Two hosts take one post at a time and talk through how Blacksmith Studio works, and why.',
  path: Path.Podcast,
  unlisted: !PODCAST_LISTED,
})

export default function PodcastPage() {
  return <PodcastPageView episodes={episodeSummaries()} />
}
