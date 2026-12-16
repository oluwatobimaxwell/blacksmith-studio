import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const DESIGN_REVIEW_PAGE: FeaturePage = {
  section: HomeSection.DesignReview,
  slug: 'design-review',
  description:
    "Review how a ticket's change looks on its own running branch inside the studio, point at what to change, and approve the design before it merges.",
  next: HomeSection.PullRequests,
  parts: [
    {
      id: 'frame',
      title: "The ticket's branch, running, in the studio.",
      body: "Design review opens the ticket's own feature environment in a frame inside the studio. Switch between desktop, tablet and phone widths, and move around the app from its address bar.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows: "The ticket's branch open in the studio's frame, switched from desktop to phone width.",
          video: Video.DesignWidths,
        },
        wallpaper: Wallpaper.Rose,
      },
      line: [
        'The environment comes from ',
        sectionLinkTo(HomeSection.Deploys, 'Deploy this branch'),
        ' on the ticket.',
      ],
    },
    {
      id: 'notes',
      title: 'Point at it, and say what to change.',
      body: 'Write a note about what you see. It keeps the page, the width and what you pointed at.',
      points: [
        { title: 'Pick', body: 'Click an element on the page, and the note is about that element.' },
        { title: 'Snip', body: 'Drag out a part of the page, and the note carries its picture.' },
        { title: 'Sketch', body: 'Draw boxes, arrows and labels on a screenshot before it goes.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'An element picked on the page, and a note being written over the frame.',
          shot: Shot.DesignPick,
        },
        wallpaper: Wallpaper.Violet,
      },
    },
    {
      id: 'kept',
      title: 'Notes kept until they are fixed.',
      body: 'Every note stays on the ticket until it is fixed. Send the open notes to the agent as one message; the agent marks each one addressed, and you confirm the fix or open it again.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The Notes tab: a fix to confirm and two open notes, each opening its page at its width.',
          shot: Shot.DesignNotes,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'approval',
      title: 'A person approves the design.',
      body: "The ticket's owner or a project manager approves the design, or asks for changes with a note. The ticket cannot close until its design is approved.",
      points: [
        { title: 'On per project', body: 'A project manager turns design review on in the work settings.' },
        {
          title: 'The tickets that need it',
          body: 'Tickets in frontend, fullstack, mobile and design areas, and any ticket marked to need it.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'The design review stage: Approve, or Ask for changes with a note.',
          shot: Shot.DesignReview,
        },
        wallpaper: Wallpaper.Moss,
      },
      line: ['Approved work moves on to its ', sectionLinkTo(HomeSection.PullRequests, 'pull request'), '.'],
    },
  ],
}
