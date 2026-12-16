import { Wallpaper } from '@/lib/backdrops'
import { type Post, PostCategory, PostDiagram, PostMark } from '../../post'
import { CODE_REVIEW_MEDIA } from '../../figure-media'
import { Term } from '../../term'
import { MediaKind } from '@/data/media/feature-media'
import { Video } from '@/data/media/videos'

export const INTRO_POST: Post = {
  slug: 'introducing-blacksmith-studio',
  title: 'Introducing Blacksmith Studio',
  summary:
    'One place for a software team to work in the age of AI: planning, building, reviewing, testing, deploying and securing, with people and an AI agent working side by side.',
  category: PostCategory.Product,
  date: '2026-12-04',
  wallpaper: Wallpaper.Moss,
  mark: PostMark.Logo,
  diagram: PostDiagram.SystemMap,
  pattern:
    'The pattern is one platform for the whole software delivery lifecycle. Planning, building, quality, shipping and security share one context, an AI agent works each stage, and a person makes every decision that matters.',
  terms: [Term.IssueTracking, Term.Sprint, Term.PullRequest, Term.CodeReview, Term.Container, Term.SelfHosting],
  figures: [
    {
      id: 'plan',
      media: {
        kind: MediaKind.Video,
        shows: 'The agent writing two more tickets into the sprint from a chat.',
        video: Video.SprintTickets,
      },
      title: 'Sprints',
      caption: 'Plan: ask the agent for more tickets, and they are written straight into the sprint.',
    },
    {
      id: 'build',
      media: {
        kind: MediaKind.Video,
        shows: 'An agent working a ticket: the chat, commands running live, and the tests passing.',
        video: Video.TicketTurn,
      },
      title: 'Tickets',
      caption: 'Build: the agent works the ticket in its chat, and every command and test runs in front of you.',
    },
    {
      id: 'review',
      media: CODE_REVIEW_MEDIA,
      title: 'Code review',
      caption: "Review: the reviewer's notes on the change, for the agent to act on.",
    },
    {
      id: 'secure',
      media: {
        kind: MediaKind.Video,
        shows: 'A scan finding a leaked key and raw SQL, both handed to the agent, fixed and opened as a pull request.',
        video: Video.SecurityScanFix,
      },
      title: 'Security',
      caption: 'Secure: a scan finds two problems in a push, and the agent fixes both in one pull request.',
    },
  ],
}
