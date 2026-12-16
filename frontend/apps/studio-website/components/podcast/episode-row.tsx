'use client'

import { PostThumb } from '@/components/blog/post-thumb'
import { ListRow } from '@/components/shared'
import type { EpisodeSummary } from '@/data/podcast/episode'
import { episodePath } from '@/lib/paths'
import { formatPostDate } from '@/lib/post-date'

/** Another episode, as one line leading to its page. */
export function EpisodeRow({ episode }: { episode: EpisodeSummary }) {
  return (
    <ListRow
      href={episodePath(episode.slug)}
      thumb={<PostThumb post={episode.post} />}
      meta={`Episode ${episode.number} · ${formatPostDate(episode.date)}`}
      title={episode.title}
    />
  )
}
