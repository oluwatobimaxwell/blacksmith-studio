import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const SPRINTS_PAGE: FeaturePage = {
  section: HomeSection.Sprints,
  slug: 'sprints',
  description:
    'Plan each sprint as one document with an AI agent beside you: the goal, the brief and every ticket in order, kept as a draft until the team commits it.',
  next: HomeSection.Board,
  parts: [
    {
      id: 'document',
      title: 'The sprint as one document.',
      body: 'Plan a sprint by writing it: its dates, its goal, a short brief, and its tickets in the order they should be done. Everything is edited in place.',
      points: [
        { title: 'Who it is for', body: 'Each ticket names the person it goes to.' },
        { title: 'The kind of work', body: 'Backend, frontend, design and the rest, with a priority.' },
        { title: 'What it waits on', body: 'Mark the tickets that must be done first.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A sprint being written: its goal, its brief, and its tickets in order with who each is for.',
          shot: Shot.SprintDocument,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'with-the-agent',
      title: 'Plan it with the agent.',
      body: 'A chat with the agent sits beside the sprint. Ask for the tickets a goal needs, or for the plan to be put in order, and it sets them up in the draft for you to keep or change.',
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: 'The agent adding tickets to a draft sprint from the chat beside it.',
          video: Video.SprintTickets,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'drafts',
      title: 'A draft until the team is ready.',
      body: 'A sprint stays a draft while it is planned, apart from the sprints already running. Save it, come back to it, and commit it when it is ready, or throw it away.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The sprints page: a draft being planned, above the sprints already running.',
          shot: Shot.Sprints,
        },
        wallpaper: Wallpaper.Ocean,
      },
    },
    {
      id: 'backlog',
      title: 'A backlog for what has no sprint yet.',
      body: 'Tickets waiting for a sprint sit in the backlog. Anyone can pick one up and work it, and whoever plans the sprints moves one into a sprint. Talk the backlog through with the agent in the chat beside it.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The backlog, with a chat with the agent beside it.',
          shot: Shot.Backlog,
        },
        wallpaper: Wallpaper.Moss,
      },
      line: [
        'Once a sprint is running, the team follows it on the ',
        sectionLinkTo(HomeSection.Board, 'sprint board'),
        '.',
      ],
    },
  ],
}
