import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const OVERVIEW_PAGE: FeaturePage = {
  section: HomeSection.Overview,
  slug: 'overview',
  description:
    'Open every project on what needs you and what changed, see how it ships, and cap what the AI may spend.',
  next: HomeSection.Sprints,
  parts: [
    {
      id: 'needs-you',
      title: 'What needs you, first.',
      body: 'Each project opens on what is waiting on you, worst first, each with the one button that moves it, and the first marked as where to start.',
      points: [
        {
          title: 'Since you last looked',
          body: 'What changed since your last visit, each change opening where it happened.',
        },
        { title: 'The team at work', body: "The project's people, you first, each with what they are on." },
        { title: 'The running sprint', body: 'The sprint as its own page shows it, or the way to plan the next one.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A project's overview: what needs you with where to start, and what changed since you last looked.",
          shot: Shot.ProjectOverview,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'delivery',
      title: 'How the project ships.',
      body: "Delivery shows what shipped over the window you pick, against the period before: how often production deploys, how often a deploy fails, how long one takes to go live and how long it stays broken after one fails, each judged against the bands teams measure themselves by. Throughput, how reviews end and each sprint's velocity sit under them.",
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The delivery scorecard: production's four figures against their bands, and velocity per sprint.",
          shot: Shot.Delivery,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'pull-requests',
      title: 'Pull requests and environments, in one place.',
      body: "The running sprint's open pull requests along the road from draft to merge, each with its branch's environment, and a tile for every environment: what it serves, since when, and what needs seeing.",
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The pull requests by step from draft to merge, above the environment tiles.',
          shot: Shot.PullRequests,
        },
        wallpaper: Wallpaper.Steel,
      },
      line: ['Every environment is set up on the ', sectionLinkTo(HomeSection.Deploys, 'deploys'), ' page.'],
    },
    {
      id: 'workspace',
      title: 'The whole workspace on one page.',
      body: 'The workspace opens on how all its work stands: its sprints, their tickets, its environments and its open pull requests, worst first. Then what needs you, and every project.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The workspace's overview: how its work stands, what needs you, and its projects.",
          shot: Shot.WorkspaceOverview,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'budgets',
      title: 'Caps on what the AI spends.',
      body: 'Set how many credits the whole workspace, every member, one member, every project or one project may spend in a day or a month. Each budget shows how much of it is used, and a cap on every member shows who is closest to it.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows:
            "The workspace's budgets: the whole workspace's month, each member's day, the project's month and one member's month, each with how much is used.",
          shot: Shot.Budgets,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
  ],
}
