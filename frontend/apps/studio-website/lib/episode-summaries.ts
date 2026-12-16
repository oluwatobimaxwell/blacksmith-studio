import { type EpisodeSummary } from '@/data/podcast/episode'
import { EPISODES } from '@/data/podcast/episodes'
import { postBySlug } from '@/data/blog/posts'
import { postSummary } from './post-summaries'

/** Every episode with the post it talks through, newest first. Server only: it reads the posts' bodies. */
export function episodeSummaries(): EpisodeSummary[] {
  return EPISODES.map((episode) => {
    const post = postBySlug(episode.postSlug)
    if (!post) throw new Error(`Episode ${episode.slug} talks through a post that does not exist`)
    return { ...episode, post: postSummary(post) }
  })
}
