import type { Post, PostSummary } from '@/data/blog/post'
import { LISTED_POSTS } from '@/data/blog/posts'
import { hasListenAudio } from './has-listen-audio'
import { readPostBody } from './post-body'
import { readingMinutes } from './reading-minutes'

/** A post with its reading time and whether it is recorded. Server only: it reads the post's files. */
export function postSummary(post: Post): PostSummary {
  return { ...post, minutes: readingMinutes(readPostBody(post.slug)), hasAudio: hasListenAudio(post.slug) }
}

/** The posts the site lists, newest first. */
export function postSummaries(): PostSummary[] {
  return LISTED_POSTS.map(postSummary)
}
