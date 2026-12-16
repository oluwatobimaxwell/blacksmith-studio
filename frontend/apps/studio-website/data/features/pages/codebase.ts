import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const CODEBASE_PAGE: FeaturePage = {
  section: HomeSection.Codebase,
  slug: 'codebase',
  description:
    'Ask an AI agent to change your code without writing a ticket, each chat on its own branch, and read and search the code right beside it.',
  next: HomeSection.Sprints,
  parts: [
    {
      id: 'chat',
      title: 'Change the code without a ticket.',
      body: "Open the studio and ask the agent for a change. Every chat gets its own branch, and everything a ticket's work has: the changes, test cases, design review, a preview and the pull request.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: "A chat with the agent: a change asked for, made on the chat's branch, and its pull request opened.",
          video: Video.CodebaseChat,
        },
        wallpaper: Wallpaper.Rose,
      },
    },
    {
      id: 'chats',
      title: 'As many chats as you need.',
      body: 'Each chat keeps its history, to open again or delete. With no ticket to close, a chat’s pull request merges as soon as its checks pass.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The codebase studio's chats down the side, one open, with its branch and its pull request.",
          shot: Shot.CodebaseStudio,
        },
        wallpaper: Wallpaper.Violet,
      },
      line: [
        'Bigger work goes into the ',
        sectionLinkTo(HomeSection.Sprints, 'sprint'),
        ', where the whole team can see it.',
      ],
    },
    {
      id: 'code',
      title: 'Read the code without cloning it.',
      body: "The studio's Code tab holds every file in the repository, as it stands on the chat's branch. The files the chat changed are marked, and so are the lines.",
      points: [
        { title: 'Ask about a line', body: 'Pick the lines you mean, and hand them to the agent with a comment.' },
        { title: 'Point at a file', body: 'Drag a file or a folder onto the chat.' },
        {
          title: 'Edit it yourself',
          body: "While the chat's machine runs, change a file and save it. It goes out with the next push.",
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows:
            "The studio's Code tab beside a chat: the repository's files, and one open with the lines the chat added marked.",
          shot: Shot.CodeTab,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'search',
      title: 'Find it in any file.',
      body: 'Search the whole repository from the top of the files. Every line that matches is listed under its file, and a click opens the file at that line.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A search of the code: each matching line under its file, and one of them open beside the chat.',
          shot: Shot.CodeSearch,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
  ],
}
