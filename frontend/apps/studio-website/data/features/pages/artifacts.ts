import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const ARTIFACTS_PAGE: FeaturePage = {
  section: HomeSection.Artifacts,
  slug: 'artifacts',
  description:
    'Keep docs, pages and whiteboards with the project. Write them yourself or have the AI agent write them, comment on them together, and hand any of them to a chat.',
  next: HomeSection.Studio,
  parts: [
    {
      id: 'writing',
      title: 'Written while the work happens.',
      body: 'Ask the agent to write something down, such as how a feature works or what was decided, and it saves it as an artifact. Read it beside the chat, and edit it there.',
      points: [
        { title: 'Ask for one', body: 'Type /write-artifact in a chat and say what it is about.' },
        { title: 'Write your own', body: 'Start a doc, a page or a whiteboard, with the agent beside you when you want help.' },
        { title: 'Upload a file', body: 'Add one you already have.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A design note the agent wrote, open to read beside the chat that wrote it.',
          shot: Shot.StudioArtifacts,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'whiteboards',
      title: 'Draw it out on a whiteboard.',
      body: 'Boxes, arrows, notes, tables and pictures on one board. Ask the agent for a diagram and it draws one you can move around and change.',
      points: [
        { title: 'Laid out for you', body: 'The agent places and connects every box, so nothing overlaps.' },
        { title: 'Find your way', body: 'A small map shows the whole board, and one click puts it back in the middle.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A whiteboard of how a Stripe payment reaches the app, beside the chat.',
          shot: Shot.Whiteboard,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'pages',
      title: 'Pages you can try at every size.',
      body: 'A page is a working web page: a screen to agree on, a prototype or a one-pager. See it on a desktop, a tablet or a phone, and read its code beside it.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A pay-an-invoice page, shown at phone width.',
          shot: Shot.ArtifactPage,
        },
        wallpaper: Wallpaper.Rose,
      },
    },
    {
      id: 'comments',
      title: 'Comment, and the agent answers.',
      body: 'Select a few words and leave a comment, or comment on the whole artifact. Ask the agent in the thread and it replies there, with its change shown in the text for you to accept or reject.',
      points: [
        { title: 'Threads in the margin', body: 'Each comment sits beside the words it is about, and the panel lists them all.' },
        { title: 'Changes you approve', body: 'Nothing the agent suggests goes in until you accept it.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A comment thread with the agent's reply, and its suggested change marked in the text.",
          shot: Shot.ArtifactComments,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'working',
      title: 'Watch the agent write.',
      body: 'When you ask from inside an artifact, the agent works on it in place, and the chat stays as it was. A frame shows it is working, the view follows its changes, and Stop ends it at any time.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A doc with a green frame and Following Agent while the agent writes it.',
          shot: Shot.ArtifactAgentWorking,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'tabs',
      title: 'Open as many as you need.',
      body: 'Each artifact opens in its own tab beside the chat, with its kind on the tab. A new tab starts a doc, a page or a whiteboard, or takes you back to what you had open.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A new tab beside the chat: start a doc, page or whiteboard, or jump back into recent work.',
          shot: Shot.NewTab,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'list',
      title: 'One place for everyone to read them.',
      body: 'The whole project sees the same list, grouped by kind. A dot marks what you have not read, and each artifact says who wrote it and who has read it.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A project's artifacts, grouped by kind, one of them unread.",
          shot: Shot.Artifacts,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'handing',
      title: 'Give the agent the spec.',
      body: 'Drag an artifact onto a chat, or press Add to chat, and the agent works from what it says.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A requirements artifact added to a message, and the agent working from it.',
          shot: Shot.HandedToChat,
        },
        wallpaper: Wallpaper.Ember,
      },
      line: ['Bigger work starts from one too: plan it as a ', sectionLinkTo(HomeSection.Sprints, 'sprint'), '.'],
    },
  ],
}
