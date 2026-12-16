import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { sectionLinkTo } from '@/lib/section-link'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePage } from './feature-page'

export const TESTS_PAGE: FeaturePage = {
  section: HomeSection.Tests,
  slug: 'tests',
  description:
    "Have the AI agent write each ticket's test cases from its change, run them yourself, and keep a record of every result with its proof.",
  next: HomeSection.DesignReview,
  parts: [
    {
      id: 'cases',
      title: 'Test cases written from the change.',
      body: 'Ask the agent for test cases. It reads the change and writes them into the conversation, and you can add cases of your own in a dialog.',
      points: [
        { title: 'Steps and the result', body: 'What each case checks, how to run it, and what should happen.' },
        { title: 'Why it is there', body: 'The reason for each case, and the files it was written from.' },
        {
          title: 'Regression checks',
          body: "After the ticket's own cases, checks that what worked before still works.",
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "The agent's test cases in the conversation, each with its steps and what should happen.",
          shot: Shot.TestCases,
        },
        wallpaper: Wallpaper.Moss,
      },
    },
    {
      id: 'run',
      title: 'Run them, mark them, keep the proof.',
      body: 'Work down the checklist and mark each case passed or failed, with screenshots or recordings as proof. A bar shows how far the cases have got, and the ticket cannot close until every case has been run.',
      points: [
        {
          title: 'Failed, with what went wrong',
          body: 'A failed case keeps your note and its evidence, which the agent works from to fix it.',
        },
        {
          title: 'Every mark kept',
          body: 'Who marked a case, when and why, newest first. A new round of QA clears the results, so an old pass never counts.',
        },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: "A case marked failed with a note and a screenshot, beside the checklist's progress.",
          shot: Shot.TestCaseFailed,
        },
        wallpaper: Wallpaper.Steel,
      },
      line: [
        'A ticket that changes what people see goes on to ',
        sectionLinkTo(HomeSection.DesignReview, 'design review'),
        '.',
      ],
    },
  ],
}
