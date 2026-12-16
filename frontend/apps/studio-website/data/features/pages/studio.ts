import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const STUDIO_PAGE: FeaturePage = {
  section: HomeSection.Studio,
  slug: 'studio',
  description:
    'One chat with an AI agent, and everything the work needs open beside it: the sprint, artifacts, code, reviews, security findings, the running page and your servers.',
  next: HomeSection.Tickets,
  parts: [
    {
      id: 'tabs',
      title: 'Open what you need, next to the chat.',
      body: 'Each part of the project opens as a tab beside the conversation. Widen a tab to work in it, or close it and just talk.',
      points: [
        { title: 'Do the work', body: 'Tickets, artifacts, the code, and everything the chat has changed.' },
        { title: 'Check it', body: 'Test cases, reviews, security findings, and a preview of the running page.' },
        { title: 'Ship it', body: 'Your environments and servers, and Go live for the branch.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The Infrastructures tab beside a chat: production is live, with its services running.',
          shot: Shot.StudioInfrastructures,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'hand-over',
      title: 'Hand it what you are looking at.',
      body: 'Add a ticket, an artifact, a security finding or a few lines of a log to your message, and the agent starts from that instead of a description of it. The details beside the chat list all of it, with everything the agent wrote or changed.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows:
            'A message with an artifact and two log lines added to it, and the chat details listing what the chat has worked on.',
          shot: Shot.HandedToChat,
        },
        wallpaper: Wallpaper.Ember,
      },
      line: [
        'Findings come from the ',
        sectionLinkTo(HomeSection.Security, 'security center'),
        ', and logs from your ',
        sectionLinkTo(HomeSection.Deploys, 'environments'),
        '.',
      ],
    },
    {
      id: 'your-own',
      title: 'Your chats are your own.',
      body: 'Everyone on the team works with the same agent, in chats of their own. Yours stay yours, each with its own branch and machine, while the sprint, the artifacts and the code are shared.',
    },
  ],
}
