import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const CODE_REVIEW_PAGE: FeaturePage = {
  section: HomeSection.Review,
  slug: 'code-review',
  description:
    'Read every change the AI agent makes, file by file or one turn at a time, comment on its lines, and have an AI reviewer read the pull request.',
  next: HomeSection.Tests,
  parts: [
    {
      id: 'changes',
      title: 'Every change, file by file.',
      body: "The Changes page shows the ticket's branch against the default branch, before there is a pull request. Mark each file as viewed while you read, and see how many are left.",
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The Changes page: the files down the left, "3 of 8 viewed", and a diff beside them.',
          shot: Shot.Changes,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'turns',
      title: 'One turn at a time.',
      body: 'Pick any turn of the chat to see only what it pushed, under what you asked for. Ask the agent to undo a turn you do not want.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'One turn picked: what was asked above its diff, and Undo.',
          shot: Shot.TurnDiff,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'comments',
      title: 'Comment on lines, as on GitHub.',
      body: 'Anyone on the ticket can pick lines and leave a comment. It stays under its lines and in the review list until it is fixed. When the lines change, it leaves the diff and stays in the list.',
      points: [
        {
          title: 'To the agent',
          body: 'Drag comments onto the chat, or send one straight away. The agent fixes them and marks each one addressed.',
        },
        {
          title: 'Resolved or reopened',
          body: "The comment's author, the ticket's owner or a project manager resolves it once fixed, or opens it again.",
        },
        { title: 'Live', body: 'A comment shows in every studio open on the ticket as soon as it is written.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'A comment under its lines in a diff, and the Review tab listing the open ones.',
          shot: Shot.CodeComments,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'reviewer',
      title: 'A second pair of eyes.',
      body: 'Press Request a review on the ticket, and the reviewer reads the pull request with the whole repository open. It approves the change, or leaves notes on its lines in GitHub for the agent to act on. After an approval, it reads whatever is pushed next.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows:
            "The reviewer's notes under the lines they are about, and the agent acting on them in the chat beside.",
          shot: Shot.ReviewNotes,
        },
        wallpaper: Wallpaper.Ocean,
      },
      line: ['Once the code is right, ', sectionLinkTo(HomeSection.Tests, 'QA tests it'), '.'],
    },
  ],
}
