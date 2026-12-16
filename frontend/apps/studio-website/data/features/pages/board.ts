import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const BOARD_PAGE: FeaturePage = {
  section: HomeSection.Board,
  slug: 'board',
  description:
    'Follow a sprint on one board: every ticket with its person, the pace against the days left, and what needs someone today.',
  next: HomeSection.Artifacts,
  parts: [
    {
      id: 'board',
      title: 'Every ticket, where it stands.',
      body: 'The board shows the sprint in a column per stage, each ticket with the person it belongs to. Drag a ticket to reorder it, or switch to a list. Cancelled work waits in a drawer, out of the way, until someone brings it back.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The sprint board mid-sprint: a column per stage, each ticket with its person.',
          shot: Shot.SprintBoard,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'filters',
      title: 'Narrowed to what matters to you.',
      body: 'Filter the board by stage, with blocked tickets and those waiting on review counted, or by whose work it is, with yours first. One line above the board says what to do next on the sprint.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The board narrowed to one person's work, with the blocked count lit.",
          shot: Shot.SprintBoardMine,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'overview',
      title: 'The sprint at a glance.',
      body: "The sprint's overview shows its pace against the days left, where its tickets stand, and who is working right now.",
      points: [
        { title: 'Burn-up', body: "Tickets done day by day, against an even pace to the sprint's end." },
        { title: 'Needs attention', body: 'The open tickets someone should look at today, the worst first.' },
        { title: 'Workload', body: 'What each person on the team is carrying.' },
        { title: 'Latest', body: 'What the team has done lately, a burst of the same work in one line.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The sprint overview: the burn-up, what needs attention today, and each person's workload.",
          shot: Shot.SprintOverview,
        },
        wallpaper: Wallpaper.Ocean,
      },
      line: ['Open any ticket to watch the ', sectionLinkTo(HomeSection.Tickets, 'agent at work'), '.'],
    },
  ],
}
