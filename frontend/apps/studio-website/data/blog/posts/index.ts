import type { Post } from '../post'
import { TICKET_ROUTES_POST } from './how-a-ticket-finds-its-teammate/how-a-ticket-finds-its-teammate'
import { INTRO_POST } from './introducing-blacksmith-studio/introducing-blacksmith-studio'
import { KEYS_POST } from './keys-never-reach-the-teammate/keys-never-reach-the-teammate'
import { SUBSTRATE_POST } from './agent-substrate-in-blacksmith-studio/agent-substrate-in-blacksmith-studio'
import { SELF_HOST_POST } from './running-studio-on-your-own-server/running-studio-on-your-own-server'

/** Every post there is, newest first. */
export const POSTS: Post[] = [SUBSTRATE_POST, INTRO_POST, KEYS_POST, TICKET_ROUTES_POST, SELF_HOST_POST]

/** The ones the site lists. */
export const LISTED_POSTS = POSTS.filter((post) => !post.isUnlisted)

export function postBySlug(slug: string): Post | undefined {
  return POSTS.find((post) => post.slug === slug)
}
