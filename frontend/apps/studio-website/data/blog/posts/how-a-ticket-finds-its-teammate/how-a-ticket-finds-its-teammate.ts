import { Wallpaper } from '@/lib/backdrops'
import { type Post, PostCategory, PostDiagram, PostMark } from '../../post'
import { CODE_REVIEW_MEDIA } from '../../figure-media'
import { Term } from '../../term'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'

export const TICKET_ROUTES_POST: Post = {
  slug: 'how-a-ticket-finds-its-teammate',
  title: 'How tickets are assigned to AI agents',
  summary:
    'Each kind of work has an owner, advisers never build, and the reviewer never reviews their own code. How Blacksmith Studio routes a ticket to the right agent.',
  category: PostCategory.Product,
  date: '2026-12-02',
  isUnlisted: true,
  wallpaper: Wallpaper.Ember,
  mark: PostMark.People,
  diagram: PostDiagram.TicketRoutes,
  pattern:
    'The pattern is routing work by skill, the way a team triages tickets to whoever owns each area, with separation of duties: whoever writes a change never approves it.',
  terms: [Term.IssueTracking, Term.Sprint, Term.PullRequest, Term.CodeReview, Term.SeparationOfDuties, Term.CodeOwners],
  figures: [
    {
      id: 'people',
      media: {
        kind: MediaKind.Screenshot,
        shows: 'Everyone on a ticket: the people and the agents, and what each is doing.',
        shot: Shot.TicketPeople,
      },
      title: 'Tickets',
      caption: 'Everyone on a ticket: the person who owns it, the agent building it, and what each is doing now.',
    },
    {
      id: 'review',
      media: CODE_REVIEW_MEDIA,
      title: 'Code review',
      caption: 'The staff engineer reviews the change and leaves notes, and the agent who built it makes the fixes.',
    },
    {
      id: 'picker',
      media: { kind: MediaKind.Screenshot, shows: "A ticket's agent picker.", shot: Shot.TeammatePicker },
      title: 'Tickets',
      caption: "A ticket's agent picker: hand the work to anyone else on the team in one click.",
    },
  ],
}
