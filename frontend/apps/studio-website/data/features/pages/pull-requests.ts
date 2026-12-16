import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const PULL_REQUESTS_PAGE: FeaturePage = {
  section: HomeSection.PullRequests,
  slug: 'pull-requests',
  description:
    'Open each ticket’s pull request in your own GitHub, follow its checks from the ticket, have the AI agent fix the failing ones, and merge when everything has passed.',
  next: HomeSection.Codebase,
  parts: [
    {
      id: 'open',
      title: 'A pull request in your own GitHub.',
      body: 'When the work is ready, ask for the pull request from the studio. The agent writes what it changes and why, and it opens in your repository under your own name.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The pull request on GitHub, opened under the person's name, with the agent's description.",
          shot: Shot.PullRequestCard,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'checks',
      title: 'Every check, as it runs.',
      body: 'The ticket shows whether the pull request can merge, and every CI check grouped by how it went, each linking to its log on GitHub.',
      points: [
        {
          title: 'Failing checks fixed',
          body: 'Send the failing checks to the agent with one button, and it fixes them.',
        },
        {
          title: 'Kept up to date',
          body: 'When the branch conflicts with its base or falls behind it, the agent brings it up to date, or you resolve it on GitHub.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The checks on a ticket: most passed, one failed, and Fix beside them.',
          shot: Shot.Checks,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'merge',
      title: 'Merge from the ticket.',
      body: 'Once every check has passed and GitHub can merge it, merge from the ticket, which closes the ticket too. Nothing merges by itself.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A chat's pull request: every check passed, and Merge.",
          shot: Shot.CodebaseStudio,
        },
        wallpaper: Wallpaper.Moss,
      },
      line: ['Merged work can ', sectionLinkTo(HomeSection.Deploys, 'deploy'), ' on every merge.'],
    },
    {
      id: 'timeline',
      title: 'Every ticket on one timeline.',
      body: "The ticket's page opens on its next step and who takes it. Down the side is every stage it passes through: the branch, the pull request, the review, QA and the design review.",
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A ticket's page: its next step, and its stages down the side, the review approved and QA under way.",
          shot: Shot.TicketTimeline,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
  ],
}
