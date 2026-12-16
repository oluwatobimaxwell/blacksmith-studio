import { Wallpaper } from '@/lib/backdrops'
import { WhyPart } from '@/data/why/why-part'
import type { FeaturePicture } from '@/data/media/feature-picture'
import type { FeaturePart } from '@/data/features/pages'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'

/** The Why page's parts that read as a feature page's parts: what it is, its points, and the picture that shows it. */
export const SHIPS_PART: FeaturePart = {
  id: WhyPart.Ships,
  title: 'Your team ships more.',
  body: 'Every person works with an AI agent that takes a ticket from plan to pull request: the code, the tests and the changes you ask for. The person owns the ticket and decides; the agent does the typing. The same team gets more done each sprint.',
  points: [
    {
      title: 'The agent on any ticket',
      body: 'Pick the ticket, say what you want, and the agent writes the code, runs the tests and opens the pull request.',
    },
    {
      title: 'Many tickets at once',
      body: 'Each chat has its own branch and its own machine, so the work moves side by side, not in a queue.',
    },
    {
      title: 'Planned with you',
      body: 'The agent writes the sprint and its tickets with you, so the work starts clear.',
    },
  ],
  picture: {
    media: {
      kind: MediaKind.Video,
      shows: 'The agent working a ticket: the chat, commands running live, and a file it just changed.',
      video: Video.TicketTurn,
    },
    wallpaper: Wallpaper.Violet,
  },
}

/** The friction part's picture: every ticket on one board, with its person. */
export const FRICTION_PICTURE: FeaturePicture = {
  media: {
    kind: MediaKind.Screenshot,
    shows: 'The sprint board mid-sprint: every ticket with its person.',
    shot: Shot.SprintBoard,
  },
  wallpaper: Wallpaper.Ember,
}

export const SERVERS_PART: FeaturePart = {
  id: WhyPart.Servers,
  title: 'Your code, your servers.',
  body: 'The studio works on code where it already lives and ships it where you choose. Self-hosted, it runs on your own machine, and nothing leaves except to accounts of your own.',
  points: [
    { title: 'Your GitHub', body: 'Code stays in your own repositories, whichever way you run the studio.' },
    { title: 'Your servers', body: 'Deploys go to machines you own, linked to the studio by a small runner.' },
    { title: 'No telemetry', body: 'A self-hosted studio has no telemetry and no licence check.' },
    { title: 'Your AI key', body: 'Self-hosted, you pay your AI provider directly, at their price.' },
  ],
  picture: {
    media: {
      kind: MediaKind.Screenshot,
      shows: "Production's environment on the team's own servers, live.",
      shot: Shot.Environments,
    },
    wallpaper: Wallpaper.Ocean,
  },
}
