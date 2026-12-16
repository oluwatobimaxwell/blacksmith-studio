import type { Episode } from './episode'

/** Newest first. */
export const EPISODES: Episode[] = [
  {
    slug: 'the-teammate-that-holds-no-keys',
    number: 3,
    title: 'The agent that holds no keys',
    summary:
      'An AI agent clones, pushes and calls your tools, yet holds no key. The hosts walk through the grants, the gates and the machine that lasts one session.',
    date: '2026-12-02',
    postSlug: 'keys-never-reach-the-teammate',
  },
  {
    slug: 'who-builds-which-ticket',
    number: 2,
    title: 'Who builds which ticket',
    summary:
      'Why the kind of work picks the agent, why full-stack goes to the Tech Lead, and why the reviewer never writes the code.',
    date: '2026-12-02',
    postSlug: 'how-a-ticket-finds-its-teammate',
  },
  {
    slug: 'self-hosting-start-to-finish',
    number: 1,
    title: 'Self-hosting, start to finish',
    summary:
      'What a self-hosted studio needs, what the one install command does, and what the setup page checks before you begin.',
    date: '2026-12-02',
    postSlug: 'running-studio-on-your-own-server',
  },
]

export function episodeBySlug(slug: string): Episode | undefined {
  return EPISODES.find((episode) => episode.slug === slug)
}
