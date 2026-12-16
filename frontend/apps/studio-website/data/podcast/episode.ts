import type { PostSummary } from '@/data/blog/post'

/** A podcast episode: two hosts talking through one post. Its audio is `public/audio/podcast/<slug>.mp3`. */
export interface Episode {
  slug: string
  number: number
  title: string
  /** A line or two, for the list and for link previews. */
  summary: string
  /** ISO date it was published. */
  date: string
  /** The post it talks through, whose cover it wears. */
  postSlug: string
}

/** An episode with the post it talks through. */
export interface EpisodeSummary extends Episode {
  post: PostSummary
}
